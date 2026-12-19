# /// script
# requires-python = "==3.12.*"
# dependencies = ["sherpa-onnx==2.0.4", "websockets==16.0"]
# ///
"""Serve Number Buddies, its local streaming ASR recognizers, and Kokoro bilingual TTS."""

from array import array
import argparse
from collections import OrderedDict
from dataclasses import dataclass
import hashlib
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import logging
import math
import os
from pathlib import Path
import shutil
import signal
import socket
import socketserver
import sys
import tarfile
import tempfile
import threading
import time
from urllib.parse import parse_qs, quote, unquote, urlsplit
from urllib.request import ProxyHandler, build_opener
import wave

from websockets.datastructures import Headers
from websockets.frames import Opcode
from websockets.http11 import Request
from websockets.protocol import State
from websockets.server import ServerProtocol

from app_logging import configure_asr_failure_log, configure_logging, get_logger
from profile_store import MAX_PROFILE_BODY, ProfileStore, ProfileStoreError, ValidationError


ROOT = Path(__file__).resolve().parent
RESOURCES = ROOT / "resources"
DEFAULT_PROFILES_DIR = ROOT / "data" / "profiles"
RESOURCE_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".mp3": "audio/mpeg",
}
CACHE = Path(os.environ.get("XDG_CACHE_HOME") or Path.home() / ".cache") / "number-buddies"
ASR_LOG_PATH = ROOT / "asr_failures.log"
server_logger = get_logger("Server")
http_logger = get_logger("HTTP")
ws_logger = get_logger("WS")
ws_logger.setLevel(logging.WARNING)
asr_logger = get_logger("ASR")
asr_failure_logger = get_logger("ASR.failures")
tts_logger = get_logger("TTS")
RATE = 16_000
MAX_STREAM_RATE = 192_000
MAX_STREAM_PACKET = MAX_STREAM_RATE  # Half a second of PCM16 at the highest input rate.
MODEL_RELEASE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models"
TTS_MODEL_RELEASE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models"
VOCODER_MODEL_RELEASE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/vocoder-models"
MAX_TTS_TEXT_LENGTH = 120
TTS_CACHE_LIMIT = 256
TTS_CACHED_WARMUP_TIMEOUT = 5


@dataclass(frozen=True)
class ExtraDownload:
    filename: str
    url: str
    size: int
    sha256: str


@dataclass(frozen=True)
class TtsModel:
    kind: str  # "matcha" or "kokoro"
    label: str
    name: str
    size: int
    sha256: str
    files: tuple[str, ...]
    directories: tuple[str, ...]
    sid: int
    speed: float
    warmup_text: str
    extra: tuple[ExtraDownload, ...] = ()
    noise_scale: float = 1.0

    @property
    def verification_stamp(self):
        return ":".join((self.sha256, *(item.sha256 for item in self.extra)))


TTS_MODELS = {
    # Gentle, warm young Mandarin female voice (Matcha zh-en + Vocos 16 kHz vocoder):
    # clear Putonghua pronunciation (including 9/九 across all positions) suited for young children.
    "zh": TtsModel(
        kind="matcha",
        label="Matcha Mandarin neural TTS",
        name="matcha-icefall-zh-en",
        size=79_033_838,
        sha256="271b804af570400d3bcdcb53bf6e53cc9f75180ee763b9f13eb5eaf2b0d086ef",
        files=("model-steps-3.onnx", "lexicon.txt", "tokens.txt"),
        directories=(),
        sid=0,
        speed=0.96,
        noise_scale=0.667,
        warmup_text="一加一，等于几。",
        extra=(
            ExtraDownload(
                "vocos-16khz-univ.onnx",
                f"{VOCODER_MODEL_RELEASE}/vocos-16khz-univ.onnx",
                53_882_848,
                "b599142a1fb8ff03de3e84ac35ff537c619e56f4267a6fe894851a42844acf9e",
            ),
        ),
    ),
    # Kokoro v1.0 af_heart (sid 3), paced for early learners.
    "en": TtsModel(
        kind="kokoro",
        label="Kokoro v1.0 English neural TTS (af_heart)",
        name="kokoro-multi-lang-v1_0",
        size=349_886_476,
        sha256="60703707bc05ccd48d60e1eb723f38b07d6e474795a0b6a588d7220400e0f7a4",
        files=("model.onnx", "voices.bin", "tokens.txt", "lexicon-us-en.txt"),
        directories=(),
        sid=3,
        speed=0.80,
        warmup_text="What is one plus one?",
    ),
}


@dataclass(frozen=True)
class StreamingModel:
    label: str
    name: str
    size: int
    sha256: str
    files: tuple[str, ...]
    decoding_method: str
    chunk_seconds: float
    right_seconds: float
    min_tail_seconds: float
    hotwords: tuple[str, ...]
    command_hotwords: tuple[str, ...] = ()
    hotwords_score: float = 2.2
    max_hotword_boost: float = 4.4
    command_hotword_score: float = 1.8
    command_hotword_boost: float = 4.4
    max_active_paths: int = 6


MODELS = {
    "zh": StreamingModel(
        "Mandarin streaming Zipformer INT8",
        "sherpa-onnx-streaming-zipformer-zh-int8-2025-06-30",
        132_634_597,
        "5a2832047ea1f97dd0dc595b816c230c4bafad65cfc0341fa57517cadc50afd0",
        ("encoder.int8.onnx", "decoder.onnx", "joiner.int8.onnx", "tokens.txt"),
        "modified_beam_search",
        0.32,
        0.13,
        0.50,
        (
            "零", "一", "二", "两", "三", "四", "五", "六", "七", "八", "九", "十",
            "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八",
        ),
        command_hotwords=(
            "暂停", "继续", "提示", "看答案", "再看一遍", "再说一遍", "结束本轮", "告诉我",
        ),
    ),
    "en": StreamingModel(
        "English streaming Kroko Zipformer",
        "sherpa-onnx-streaming-zipformer-en-kroko-2025-08-06",
        57_267_600,
        "c8676e5ff9ac2a85296e53ee0fd4d5fb1db6770e7a7647166eeafe349ade6834",
        ("encoder.onnx", "decoder.onnx", "joiner.onnx", "tokens.txt"),
        "modified_beam_search",
        1.28,
        0.13,
        0.40,
        (
            "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
            "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen",
        ),
        command_hotwords=(
            "pause", "resume", "continue", "hint", "give me a hint", "repeat", "show answer", "finish round",
        ),
        hotwords_score=1.5,
        max_hotword_boost=4.2,
        command_hotword_score=1.2,
        command_hotword_boost=3.2,
    ),
}


def model_directory(model):
    destination = CACHE / model.name
    marker = destination / ".verified"
    if (marker.is_file() and marker.read_text() == model.sha256
            and all((destination / name).is_file() for name in model.files)):
        return destination
    if os.environ.get("UV_OFFLINE", "").lower() in {"1", "true"}:
        raise RuntimeError(f"{model.label} is missing from the local cache")

    CACHE.mkdir(parents=True, exist_ok=True)
    asr_logger.info("downloading %s (%.0f MB)…", model.label, model.size / 1_000_000)
    # ProxyHandler reads the system and environment proxy settings, including HTTPS_PROXY.
    downloader = build_opener(ProxyHandler())
    with tempfile.TemporaryDirectory(dir=CACHE) as temporary:
        staging = Path(temporary)
        archive_path = staging / "model.tar.bz2"
        digest = hashlib.sha256()
        received = 0
        url = f"{MODEL_RELEASE}/{model.name}.tar.bz2"
        with downloader.open(url, timeout=30) as response, archive_path.open("wb") as archive:
            while chunk := response.read(1024 * 1024):
                received += len(chunk)
                if received > model.size:
                    raise ValueError(f"Unexpected {model.label} download size")
                digest.update(chunk)
                archive.write(chunk)
        if received != model.size or digest.hexdigest() != model.sha256:
            raise ValueError(f"{model.label} download did not match the pinned checksum")
        extracted = set()
        with tarfile.open(archive_path, "r:bz2") as archive:
            for member in archive:
                path = Path(member.name)
                if path.parts[:-1] != (model.name,) or path.name not in model.files:
                    continue
                if not member.isfile() or path.name in extracted:
                    raise ValueError("Invalid model archive")
                with archive.extractfile(member) as source, (staging / path.name).open("wb") as target:
                    shutil.copyfileobj(source, target)
                extracted.add(path.name)
        if extracted != set(model.files):
            raise ValueError(f"{model.label} model files not found in the archive")

        destination.mkdir(exist_ok=True)
        for name in model.files:
            (staging / name).replace(destination / name)
        (staging / ".verified").write_text(model.sha256)
        (staging / ".verified").replace(marker)
    return destination


def download_verified(downloader, url, target_path, expected_size, expected_sha256, label):
    digest = hashlib.sha256()
    received = 0
    with downloader.open(url, timeout=60) as response, target_path.open("wb") as target:
        while chunk := response.read(1024 * 1024):
            received += len(chunk)
            if received > expected_size:
                raise ValueError(f"Unexpected {label} download size")
            digest.update(chunk)
            target.write(chunk)
    if received != expected_size or digest.hexdigest() != expected_sha256:
        raise ValueError(f"{label} download did not match the pinned checksum")


def tts_model_cached(language="zh"):
    model = TTS_MODELS[language]
    destination = CACHE / model.name
    marker = destination / ".verified"
    expected_files = (*model.files, *(item.filename for item in model.extra))
    try:
        return (
            marker.is_file()
            and marker.read_text().strip() == model.verification_stamp
            and all((destination / name).is_file() for name in expected_files)
            and all((destination / directory).is_dir() and any((destination / directory).iterdir())
                    for directory in model.directories)
        )
    except OSError:
        return False


def tts_model_directory(language):
    model = TTS_MODELS[language]
    destination = CACHE / model.name
    marker = destination / ".verified"
    if tts_model_cached(language):
        return destination
    if os.environ.get("UV_OFFLINE", "").lower() in {"1", "true"}:
        raise RuntimeError(f"{model.label} is missing from the local cache")

    CACHE.mkdir(parents=True, exist_ok=True)
    total_mb = (model.size + sum(item.size for item in model.extra)) / 1_000_000
    tts_logger.info("downloading %s (%.0f MB)…", model.label, total_mb)
    downloader = build_opener(ProxyHandler())
    with tempfile.TemporaryDirectory(dir=CACHE) as temporary:
        staging = Path(temporary)
        archive_path = staging / "model.tar.bz2"
        url = f"{TTS_MODEL_RELEASE}/{model.name}.tar.bz2"
        download_verified(downloader, url, archive_path, model.size, model.sha256, model.label)

        extracted_files = set()
        extracted_dirs = set()
        with tarfile.open(archive_path, "r:bz2") as archive:
            for member in archive:
                path = Path(member.name)
                if path.is_absolute() or ".." in path.parts or not path.parts or path.parts[0] != model.name:
                    continue
                if not member.isfile():
                    continue
                rel = path.parts[1:]
                if len(rel) == 1 and rel[0] in model.files:
                    if rel[0] in extracted_files:
                        raise ValueError("Invalid TTS model archive")
                    target_path = staging / rel[0]
                    extracted_files.add(rel[0])
                elif len(rel) >= 2 and rel[0] in model.directories:
                    target_path = staging.joinpath(*rel)
                    target_path.parent.mkdir(parents=True, exist_ok=True)
                    extracted_dirs.add(rel[0])
                else:
                    continue
                with archive.extractfile(member) as source, target_path.open("wb") as target:
                    shutil.copyfileobj(source, target)

        if extracted_files != set(model.files) or extracted_dirs != set(model.directories):
            raise ValueError(f"{model.label} files not found in the archive")

        for item in model.extra:
            download_verified(
                downloader,
                item.url,
                staging / item.filename,
                item.size,
                item.sha256,
                f"{model.label} ({item.filename})",
            )

        destination.mkdir(exist_ok=True)
        for name in (*model.files, *(item.filename for item in model.extra)):
            (staging / name).replace(destination / name)
        for directory in model.directories:
            dest_dir = destination / directory
            if dest_dir.exists():
                shutil.rmtree(dest_dir)
            (staging / directory).replace(dest_dir)
        (staging / ".verified").write_text(model.verification_stamp)
        (staging / ".verified").replace(marker)
    return destination


def prepare_tts_text(language, text):
    """Apply model-specific pronunciation hints without altering client-facing prompt text."""
    if language == "zh" and text.startswith(("一加", "一减", "一乘", "一除")):
        # Prevent Mandarin tone sandhi (yì) on leading 一 so math prompts keep 1st-tone yī.
        return f"一;{text[1:]}"
    return text


def encode_speech_wav(samples, sample_rate):
    if not samples:
        return b""
    # Trim excessive leading/trailing dead silence while preserving a natural 25 ms margin.
    threshold = 0.004
    margin = max(1, sample_rate // 40)
    first = 0
    last = len(samples) - 1
    while first < len(samples) and abs(samples[first]) < threshold:
        first += 1
    while last > first and abs(samples[last]) < threshold:
        last -= 1
    if first <= last:
        start = max(0, first - margin)
        end = min(len(samples), last + 1 + margin)
        trimmed = list(samples[start:end])
    else:
        trimmed = list(samples)

    peak = max((abs(sample) for sample in trimmed), default=0.0)
    scale = min(3.5, 0.85 / peak) if peak > 1e-4 else 1.0
    fade = min(max(1, sample_rate // 200), len(trimmed) // 4)
    pcm = array("h")
    total = len(trimmed)
    for index, value in enumerate(trimmed):
        envelope = 1.0
        if index < fade:
            envelope = index / fade
        elif index >= total - fade:
            envelope = (total - 1 - index) / fade
        scaled = max(-1.0, min(1.0, value * scale * envelope))
        pcm.append(int(round(scaled * (32768 if scaled < 0 else 32767))))
    if sys.byteorder != "little":
        pcm.byteswap()

    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm.tobytes())
    return buffer.getvalue()


def tokenize_hotword_variants(phrase, vocab, limit=4):
    """Return shortest SentencePiece tokenizations present in tokens.txt."""
    text = "".join("▁" + word for word in phrase.split())
    length = len(text)
    best_len = [None] * (length + 1)
    best_paths = [[] for _ in range(length + 1)]
    best_len[0] = 0
    best_paths[0] = [[]]
    for start in range(length):
        if best_len[start] is None:
            continue
        for end in range(start + 1, min(length, start + 16) + 1):
            piece = text[start:end]
            if piece not in vocab:
                continue
            candidate_len = best_len[start] + 1
            if best_len[end] is None or candidate_len < best_len[end]:
                best_len[end] = candidate_len
                best_paths[end] = [path + [piece] for path in best_paths[start][:limit]]
            elif candidate_len == best_len[end] and len(best_paths[end]) < limit:
                for path in best_paths[start]:
                    if len(best_paths[end]) >= limit:
                        break
                    best_paths[end].append(path + [piece])
    return [" ".join(path) for path in best_paths[length]]


def tokenize_hotword_bpe(phrase, tok_id):
    """Segment a phrase using BPE merge priority (lowest token id in tokens.txt)."""
    symbols = list("".join("▁" + word for word in phrase.split()))
    if any(symbol not in tok_id for symbol in symbols):
        return None
    while True:
        best_index = -1
        best_id = len(tok_id)
        for index in range(len(symbols) - 1):
            merged = symbols[index] + symbols[index + 1]
            token_id = tok_id.get(merged)
            if token_id is not None and token_id < best_id:
                best_index = index
                best_id = token_id
        if best_index < 0:
            break
        symbols[best_index:best_index + 2] = [symbols[best_index] + symbols[best_index + 1]]
    return " ".join(symbols)


def hotwords_file(directory, tokens_name, model):
    tok_id = {}
    for line in (directory / tokens_name).read_text(encoding="utf-8").splitlines():
        if line.strip():
            token, index = line.split()
            tok_id[token] = int(index)
    vocab = set(tok_id)
    lines = []
    seen = set()
    groups = (
        (model.hotwords, model.hotwords_score, model.max_hotword_boost),
        (model.command_hotwords, model.command_hotword_score, model.command_hotword_boost),
    )
    for phrases, max_token_score, max_phrase_boost in groups:
        for phrase in phrases:
            variants = [phrase]
            # English Kroko Zipformer capitalizes utterance-initial tokens (e.g. "▁N ine", "▁F ive").
            is_ascii_lower = phrase[0].isascii() and phrase[0].islower()
            if is_ascii_lower:
                variants.insert(0, phrase[0].upper() + phrase[1:])
            for variant in variants:
                candidates = tokenize_hotword_variants(variant, vocab)
                if is_ascii_lower:
                    bpe = tokenize_hotword_bpe(variant, tok_id)
                    if bpe:
                        candidates.append(bpe)
                for tokenized in candidates:
                    if not tokenized or tokenized in seen:
                        continue
                    seen.add(tokenized)
                    token_count = len(tokenized.split())
                    # Scale per-token boost by sequence length so multi-token phrases don't dominate beam search.
                    per_token = min(max_token_score, max_phrase_boost / max(1, token_count))
                    lines.append(f"{tokenized} :{per_token:.2f}")
    content = "\n".join(lines) + "\n"
    path = directory / "hotwords.txt"
    if not path.is_file() or path.read_text(encoding="utf-8") != content:
        path.write_text(content, encoding="utf-8")
    return path


def log_asr_failure(reason, message="", *, level=logging.WARNING):
    details = f"{reason} {message}" if message else reason
    asr_failure_logger.log(level, "%s", details)


def frame_energy(frame):
    average = sum(frame) / len(frame)
    return sum((sample - average) ** 2 for sample in frame) / len(frame)


def contains_sound(samples, rate=RATE):
    frame_size = rate // 50
    # Keep the PCM gate close to the browser's quiet-speech threshold while rejecting mic hiss.
    for start in range(0, len(samples) - frame_size // 2 + 1, frame_size):
        frame = samples[start:start + frame_size]
        if frame_energy(frame) >= 100 ** 2 and max(frame) - min(frame) >= 400:
            return True
    return False


def tail_silence_frames(model, frame_count, rate=RATE):
    # Flush the Zipformer chunk and right-context window so trailing syllables are decoded.
    duration = frame_count / rate
    chunks = max(1, math.ceil(duration / model.chunk_seconds))
    target = chunks * model.chunk_seconds + model.right_seconds + 0.05
    return int(round(max(model.min_tail_seconds, target - duration) * rate))


def extract_energy_core(waveform, rate=RATE, margin_seconds=0.055, ratio=0.16):
    """Isolate the high-energy speech core so surrounding TTS/BGM bleed doesn't confuse decoding."""
    frame_size = rate // 50
    if len(waveform) < frame_size * 4:
        return None
    rms_values = []
    for start in range(0, len(waveform), frame_size):
        frame = waveform[start:start + frame_size]
        if not frame:
            break
        rms_values.append(math.sqrt(frame_energy(frame)))
    max_rms = max(rms_values, default=0.0)
    if max_rms < 0.025:
        return None
    threshold = max(0.012, max_rms * ratio)
    active = [index for index, rms in enumerate(rms_values) if rms >= threshold]
    if not active:
        return None
    margin_frames = max(1, int(round(margin_seconds * rate / frame_size)))
    start_sample = max(0, (active[0] - margin_frames) * frame_size)
    end_sample = min(len(waveform), (active[-1] + 1 + margin_frames) * frame_size)
    min_trim = int(0.08 * rate)
    if start_sample < min_trim and len(waveform) - end_sample < min_trim:
        return None
    core = waveform[start_sample:end_sample]
    return [0.0] * int(0.20 * rate) + core + [0.0] * int(0.24 * rate)


class StreamResampler:
    """Hann-windowed sinc resampler so sherpa-onnx always receives 16 kHz audio."""

    ZERO_CROSSINGS = 6
    CUTOFF = 0.95

    def __init__(self, in_rate, out_rate=RATE):
        divisor = math.gcd(in_rate, out_rate)
        self.in_rate = in_rate
        self.out_rate = out_rate
        self.up = out_rate // divisor
        self.down = in_rate // divisor
        self.scale = min(1.0, out_rate / in_rate) * self.CUTOFF
        self.half_width = math.ceil(self.ZERO_CROSSINGS / self.scale)
        self.kernels = {} if self.up <= 640 else None
        self.buffer = []
        self.base = 0
        self.out_index = 0

    def kernel(self, phase):
        if self.kernels is not None and phase in self.kernels:
            return self.kernels[phase]
        fraction = ((phase * self.down) % self.up) / self.up
        start = math.ceil(fraction - self.half_width)
        end = math.floor(fraction + self.half_width)
        weights = []
        total = 0.0
        for index in range(start, end + 1):
            distance = (fraction - index) * self.scale
            ratio = distance / self.ZERO_CROSSINGS
            if abs(ratio) >= 1.0:
                weight = 0.0
            else:
                sinc = 1.0 if distance == 0.0 else math.sin(math.pi * distance) / (math.pi * distance)
                weight = sinc * 0.5 * (1.0 + math.cos(math.pi * ratio))
            weights.append(weight)
            total += weight
        entry = (start, end, [weight / total for weight in weights])
        if self.kernels is not None:
            self.kernels[phase] = entry
        return entry

    def push(self, samples):
        if not samples:
            return []
        self.buffer.extend(samples)
        return self.drain(final=False)

    def flush(self):
        return self.drain(final=True)

    def drain(self, final):
        total_in = self.base + len(self.buffer)
        if final:
            target_out = (total_in * self.out_rate) // self.in_rate
        else:
            max_center = total_in - 1 - self.half_width
            target_out = 0 if max_center < 0 else ((max_center + 1) * self.up - 1) // self.down + 1
        if target_out <= self.out_index:
            if final:
                self.base = total_in
                self.buffer.clear()
            return []

        output = []
        buf = self.buffer
        base = self.base
        up = self.up
        down = self.down
        sumprod = math.sumprod
        for out_index in range(self.out_index, target_out):
            center = (out_index * down) // up
            start, end, weights = self.kernel(out_index % up)
            first = center + start
            if first >= base and center + end < total_in:
                offset = first - base
                output.append(sumprod(buf[offset:offset + len(weights)], weights))
            else:
                left = max(0, base - first)
                right = min(len(weights), total_in - first)
                offset = first + left - base
                output.append(sumprod(buf[offset:offset + (right - left)], weights[left:right]))

        self.out_index = target_out
        if final:
            self.base = total_in
            self.buffer.clear()
        else:
            next_center = (self.out_index * down) // up
            drop = max(0, next_center - self.half_width - base)
            if drop > 0:
                del self.buffer[:drop]
                self.base += drop
        return output


class Voice:
    def __init__(self):
        self.guard = threading.Lock()
        self.state = {}
        self.recognizers = {}

    def status(self, language):
        with self.guard:
            if language not in self.state:
                self.state[language] = "loading"
                threading.Thread(target=self.load, args=(language,), daemon=True).start()
            return self.state[language]

    def load(self, language):
        try:
            import sherpa_onnx

            model = MODELS[language]
            directory = model_directory(model)
            encoder, decoder, joiner, tokens = model.files
            hotwords = hotwords_file(directory, tokens, model)
            recognizer = sherpa_onnx.OnlineRecognizer.from_transducer(
                encoder=str(directory / encoder),
                decoder=str(directory / decoder),
                joiner=str(directory / joiner),
                tokens=str(directory / tokens),
                num_threads=2,
                decoding_method=model.decoding_method,
                max_active_paths=model.max_active_paths,
                hotwords_file=str(hotwords),
                hotwords_score=model.hotwords_score,
            )
            warmup_frames = int(round((model.chunk_seconds + model.right_seconds + 0.1) * RATE))
            stream = recognizer.create_stream()
            stream.accept_waveform(RATE, [0.0] * warmup_frames)
            stream.input_finished()
            while recognizer.is_ready(stream):
                recognizer.decode_stream(stream)
        except Exception as error:
            asr_logger.error("unavailable %s %s: %s", language, MODELS[language].label, error)
            with self.guard:
                self.state[language] = "unavailable"
        else:
            with self.guard:
                self.recognizers[language] = (recognizer, threading.Lock())
                self.state[language] = "ready"
            asr_logger.info("ready %s %s", language, MODELS[language].label)


class Speaker:
    def __init__(self):
        self.guard = threading.Condition()
        self.state = {}
        self.engines = {}
        self.cache = OrderedDict()

    def status(self, language, *, wait_for_cached=0):
        with self.guard:
            if language not in self.state:
                self.state[language] = "loading"
                threading.Thread(target=self.load, args=(language,), daemon=True).start()
            if wait_for_cached and self.state[language] == "loading" and tts_model_cached(language):
                self.guard.wait_for(lambda: self.state[language] != "loading", timeout=wait_for_cached)
            return self.state[language]

    def load(self, language):
        model = TTS_MODELS[language]
        try:
            import sherpa_onnx

            directory = tts_model_directory(language)
            threads = min(4, os.cpu_count() or 2)
            if model.kind == "matcha":
                vocoder = next(
                    (item.filename for item in model.extra if item.filename.startswith("vocos")),
                    "vocos-22khz-univ.onnx",
                )
                matcha_kwargs = {
                    "acoustic_model": str(directory / "model-steps-3.onnx"),
                    "vocoder": str(directory / vocoder),
                    "lexicon": str(directory / "lexicon.txt"),
                    "tokens": str(directory / "tokens.txt"),
                    "noise_scale": model.noise_scale,
                }
                if "dict" in model.directories:
                    matcha_kwargs["dict_dir"] = str(directory / "dict")
                model_config = sherpa_onnx.OfflineTtsModelConfig(
                    matcha=sherpa_onnx.OfflineTtsMatchaModelConfig(**matcha_kwargs),
                    num_threads=threads,
                    provider="cpu",
                )
            else:
                model_config = sherpa_onnx.OfflineTtsModelConfig(
                    kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                        model=str(directory / "model.onnx"),
                        voices=str(directory / "voices.bin"),
                        tokens=str(directory / "tokens.txt"),
                        lexicon=str(directory / "lexicon-us-en.txt"),
                    ),
                    num_threads=threads,
                    provider="cpu",
                )
            engine = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=model_config))
            engine.generate(prepare_tts_text(language, model.warmup_text), sid=model.sid, speed=model.speed)
        except Exception as error:
            tts_logger.error("unavailable %s %s: %s", language, model.label, error)
            with self.guard:
                self.state[language] = "unavailable"
                self.guard.notify_all()
        else:
            with self.guard:
                self.engines[language] = (engine, threading.Lock())
                self.state[language] = "ready"
                self.guard.notify_all()
            tts_logger.info("ready %s %s", language, model.label)

    def synthesize(self, language, text):
        key = (language, text)
        with self.guard:
            cached = self.cache.get(key)
            if cached is not None:
                self.cache.move_to_end(key)
                return cached
            entry = self.engines.get(language)
        if entry is None:
            return None
        engine, synth_guard = entry
        model = TTS_MODELS[language]
        spoken_text = prepare_tts_text(language, text)
        with synth_guard:
            audio = engine.generate(spoken_text, sid=model.sid, speed=model.speed)
        wav = encode_speech_wav(audio.samples, audio.sample_rate)
        if not wav:
            return None
        with self.guard:
            self.cache[key] = wav
            self.cache.move_to_end(key)
            while len(self.cache) > TTS_CACHE_LIMIT:
                self.cache.popitem(last=False)
        return wav


class Handler(BaseHTTPRequestHandler):
    voice = Voice()
    speaker = Speaker()
    stream_slots = threading.BoundedSemaphore(4)

    @property
    def profiles(self):
        return self.server.profiles

    def log_request(self, code="-", size="-"):
        if isinstance(code, HTTPStatus):
            code = code.value
        if hasattr(self, "command") and hasattr(self, "path"):
            request = f"{self.command} {self.path}"
        else:
            request = self.requestline
        request = request.translate(self._control_char_table)
        if isinstance(code, int) and code >= 500:
            level = logging.ERROR
        elif isinstance(code, int) and code >= 400:
            level = logging.WARNING
        else:
            level = logging.INFO
        http_logger.log(level, "%s %s %s", self.address_string(), request, code)

    def log_error(self, format, *args):
        message = (format % args).translate(self._control_char_table)
        http_logger.error("%s %s", self.address_string(), message)

    def log_message(self, format, *args):
        message = (format % args).translate(self._control_char_table)
        http_logger.info("%s %s", self.address_string(), message)

    def response(self, status, body, content_type, cache_control="no-store", extra_headers=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache_control)
        self.send_header("X-Content-Type-Options", "nosniff")
        if extra_headers:
            for name, value in extra_headers.items():
                self.send_header(name, value)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The browser can cancel an in-flight request.

    def json(self, response_status, extra_headers=None, **fields):
        body = json.dumps(fields, ensure_ascii=False).encode()
        self.response(response_status, body, "application/json; charset=utf-8", extra_headers=extra_headers)

    def json_body(self, response_status, payload, extra_headers=None):
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.response(response_status, body, "application/json; charset=utf-8", extra_headers=extra_headers)

    def read_json_body(self, max_bytes=MAX_PROFILE_BODY):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise ValidationError("Invalid Content-Length") from error
        if not 0 < length <= max_bytes:
            raise ValidationError("Invalid request body length")
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, UnicodeDecodeError, OSError) as error:
            raise ValidationError("Invalid JSON payload") from error
        if not isinstance(data, dict):
            raise ValidationError("Expected JSON object")
        return data

    def send_store_error(self, error):
        payload = {"error": error.message}
        if error.payload:
            payload.update(error.payload)
        self.json_body(error.status, payload)

    def parse_profile_route(self, path):
        if path == "/api/profiles":
            return ("collection", None)
        if not path.startswith("/api/profiles/"):
            return (None, None)
        remainder = path.removeprefix("/api/profiles/")
        parts = [unquote(part) for part in remainder.split("/") if part]
        if len(parts) == 1:
            return ("item", parts[0])
        if len(parts) == 2 and parts[1] == "export":
            return ("export", parts[0])
        return ("unknown", None)

    def language(self, query):
        languages = parse_qs(query, keep_blank_values=True).get("language", ["zh"])
        if len(languages) == 1 and languages[0] in MODELS:
            return languages[0]
        self.json(HTTPStatus.BAD_REQUEST, error="Choose zh or en")
        return None

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path in ("/", "/index.html"):
            self.response(HTTPStatus.OK, (ROOT / "index.html").read_bytes(), "text/html; charset=utf-8")
        elif url.path.startswith("/resources/"):
            self.serve_resource(url.path.removeprefix("/resources/"))
        elif url.path == "/asr/status":
            if language := self.language(url.query):
                self.json(HTTPStatus.OK, status=self.voice.status(language))
        elif url.path == "/asr/stream":
            if language := self.language(url.query):
                self.stream_audio(language, url.query)
        elif url.path == "/tts/status":
            if language := self.language(url.query):
                self.json(HTTPStatus.OK, status=self.speaker.status(language), model=TTS_MODELS[language].name)
        elif url.path == "/tts/speak":
            if language := self.language(url.query):
                self.speak_text(language, url.query)
        elif url.path == "/api/profiles" or url.path.startswith("/api/profiles/"):
            self.handle_profile_get(url)
        else:
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")

    def do_POST(self):
        url = urlsplit(self.path)
        if url.path == "/api/profiles":
            self.handle_profile_create()
            return
        if url.path != "/asr/log":
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")
            return
        try:
            data = self.read_json_body(max_bytes=1024)
        except ProfileStoreError:
            self.json(HTTPStatus.BAD_REQUEST, error="Invalid log payload")
            return

        language = data.get("language") if data.get("language") in MODELS else "?"
        context = str(data.get("context", ""))[:40]
        reason = str(data.get("reason", "miss")).strip()[:24] or "miss"
        transcript = data.get("transcript")
        parsed = data.get("parsed")
        parts = [language]
        if context:
            parts.append(context)
        if isinstance(transcript, str):
            parts.append(f"transcript={transcript[:80]!r}")
        if parsed is not None:
            parts.append(f"parsed={parsed!r}")
        log_asr_failure(
            reason,
            " ".join(parts),
            level=logging.ERROR if reason == "error" else logging.WARNING,
        )
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_PATCH(self):
        url = urlsplit(self.path)
        kind, profile_id = self.parse_profile_route(url.path)
        if kind != "item":
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")
            return
        try:
            patch = self.read_json_body()
            result = self.profiles.patch_profile(profile_id, patch)
        except ProfileStoreError as error:
            self.send_store_error(error)
        else:
            etag = f'"{result["revision"]}"'
            self.json_body(HTTPStatus.OK, result, extra_headers={"ETag": etag})

    def do_PUT(self):
        url = urlsplit(self.path)
        kind, profile_id = self.parse_profile_route(url.path)
        if kind != "item":
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")
            return
        try:
            payload = self.read_json_body()
            doc, created = self.profiles.upsert_profile(profile_id, payload)
        except ProfileStoreError as error:
            self.send_store_error(error)
        else:
            etag = f'"{doc["meta"]["revision"]}"'
            status = HTTPStatus.CREATED if created else HTTPStatus.OK
            self.json_body(status, doc, extra_headers={"ETag": etag})

    def do_DELETE(self):
        url = urlsplit(self.path)
        kind, profile_id = self.parse_profile_route(url.path)
        if kind != "item":
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")
            return
        try:
            self.profiles.delete_profile(profile_id)
        except ProfileStoreError as error:
            self.send_store_error(error)
        else:
            self.send_response(HTTPStatus.NO_CONTENT)
            self.send_header("Content-Length", "0")
            self.end_headers()

    def handle_profile_get(self, url):
        kind, profile_id = self.parse_profile_route(url.path)
        try:
            if kind == "collection":
                self.json_body(
                    HTTPStatus.OK,
                    {
                        "profiles": self.profiles.list_profiles(),
                        "dataDir": str(self.profiles.profiles_dir),
                    },
                )
            elif kind == "item":
                doc, exists_on_disk, file_name = self.profiles.get_profile(profile_id)
                etag = f'"{doc["meta"]["revision"]}"'
                if_none_match = self.headers.get("If-None-Match", "").strip()
                if if_none_match and if_none_match in (etag, f"W/{etag}"):
                    self.send_response(HTTPStatus.NOT_MODIFIED)
                    self.send_header("ETag", etag)
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    return
                self.json_body(
                    HTTPStatus.OK,
                    doc,
                    extra_headers={
                        "ETag": etag,
                        "X-Profile-Exists": "1" if exists_on_disk else "0",
                        "X-Profile-File": quote(file_name),
                    },
                )
            elif kind == "export":
                raw_bytes, file_name = self.profiles.export_profile_bytes(profile_id)
                ascii_fallback = "".join(ch if ch.isascii() and ch not in '"\\' else "_" for ch in file_name)
                disposition = f"attachment; filename=\"{ascii_fallback}\"; filename*=UTF-8''{quote(file_name)}"
                self.response(
                    HTTPStatus.OK,
                    raw_bytes,
                    "application/json; charset=utf-8",
                    extra_headers={"Content-Disposition": disposition},
                )
            else:
                self.json(HTTPStatus.NOT_FOUND, error="Page not found")
        except ProfileStoreError as error:
            self.send_store_error(error)

    def handle_profile_create(self):
        try:
            data = self.read_json_body()
            doc = self.profiles.create_profile(
                name=data.get("name"),
                avatar=data.get("avatar"),
                profile_id=data.get("id"),
            )
        except ProfileStoreError as error:
            self.send_store_error(error)
        else:
            etag = f'"{doc["meta"]["revision"]}"'
            self.json_body(HTTPStatus.CREATED, doc, extra_headers={"ETag": etag})

    def serve_resource(self, name):
        try:
            path = (RESOURCES / unquote(name)).resolve()
            content_type = RESOURCE_TYPES.get(path.suffix)
            if not path.is_relative_to(RESOURCES) or content_type is None:
                raise FileNotFoundError(name)
            body = path.read_bytes()
        except (OSError, ValueError, RuntimeError):
            self.json(HTTPStatus.NOT_FOUND, error="Resource not found")
        else:
            self.response(HTTPStatus.OK, body, content_type)

    def speak_text(self, language, query):
        texts = parse_qs(query, keep_blank_values=True).get("text", [])
        if len(texts) != 1:
            self.json(HTTPStatus.BAD_REQUEST, error="Supply text to speak")
            return
        text = texts[0].strip()
        if not text or len(text) > MAX_TTS_TEXT_LENGTH or any(ord(char) < 32 for char in text):
            self.json(HTTPStatus.BAD_REQUEST, error="Invalid text to speak")
            return
        if self.speaker.status(language, wait_for_cached=TTS_CACHED_WARMUP_TIMEOUT) != "ready":
            self.json(HTTPStatus.SERVICE_UNAVAILABLE, error="Voice broadcast is unavailable")
            return
        try:
            wav = self.speaker.synthesize(language, text)
        except Exception as error:
            tts_logger.error("error %s %s", language, error)
            self.json(HTTPStatus.INTERNAL_SERVER_ERROR, error="Voice synthesis failed")
            return
        if not wav:
            self.json(HTTPStatus.SERVICE_UNAVAILABLE, error="Voice synthesis produced no audio")
            return
        self.response(HTTPStatus.OK, wav, "audio/wav")

    def stream_audio(self, language, query):
        params = parse_qs(query, keep_blank_values=True)
        rates = params.get("rate", [])
        if len(rates) != 1 or not rates[0].isascii() or not rates[0].isdecimal() or len(rates[0]) > 6:
            self.json(HTTPStatus.BAD_REQUEST, error="Supply the PCM sample rate")
            return
        rate = int(rates[0])
        if not 8000 <= rate <= MAX_STREAM_RATE:
            self.json(HTTPStatus.BAD_REQUEST, error="Unsupported PCM sample rate")
            return
        overlap = params.get("overlap", ["0"])[0] == "1"
        if self.voice.status(language) != "ready" or not self.stream_slots.acquire(blocking=False):
            self.json(HTTPStatus.SERVICE_UNAVAILABLE, error="Streaming voice is unavailable")
            return

        host = self.headers.get("Host")
        protocol = ServerProtocol(
            origins=[f"http://{host}", f"https://{host}", None],
            max_size=MAX_STREAM_PACKET,
            logger=ws_logger,
        )
        self.close_connection = True
        try:
            self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            request = Request(self.path, Headers(self.headers.raw_items()))
            protocol.receive_data(request.serialize())
            events = protocol.events_received()
            if not events:
                self.json(HTTPStatus.BAD_REQUEST, error="Invalid WebSocket handshake")
                return
            response = protocol.accept(events[0])
            protocol.send_response(response)
            self.flush_stream(protocol)
            if response.status_code == HTTPStatus.SWITCHING_PROTOCOLS:
                recognizer, guard = self.voice.recognizers[language]
                self.decode_audio_stream(
                    protocol, language, MODELS[language], recognizer, guard, rate, overlap=overlap
                )
        except OSError:
            pass  # The client stopped listening or stopped sending audio.
        except Exception as error:
            log_asr_failure("error", f"{language} {error}", level=logging.ERROR)
            if protocol.state is State.OPEN:
                protocol.send_close(1011, "Local recognition failed")
                try:
                    self.flush_stream(protocol)
                except OSError:
                    pass
        finally:
            self.stream_slots.release()

    def flush_stream(self, protocol):
        for output in protocol.data_to_send():
            if output:
                self.wfile.write(output)

    def stream_messages(self, protocol):
        message = bytearray()
        message_type = None
        deadline = time.monotonic() + 8
        while protocol.state is State.OPEN:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                protocol.send_close(1008, "Audio stream timed out")
                break
            self.connection.settimeout(min(2, remaining))
            data = self.rfile.read1(65536)
            if not data:
                return
            protocol.receive_data(data)
            self.flush_stream(protocol)
            if protocol.state is not State.OPEN:
                return
            for frame in protocol.events_received():
                if frame.opcode in (Opcode.BINARY, Opcode.TEXT):
                    message_type = frame.opcode
                elif frame.opcode is not Opcode.CONT:
                    continue
                message.extend(frame.data)
                if frame.fin:
                    yield message_type, message
                    message.clear()
        self.flush_stream(protocol)

    def decode_waveform(self, model, recognizer, guard, waveform):
        stream = recognizer.create_stream()
        stream.accept_waveform(RATE, waveform)
        tail = tail_silence_frames(model, len(waveform), RATE)
        stream.accept_waveform(RATE, [0.0] * tail)
        stream.input_finished()
        with guard:
            while recognizer.is_ready(stream):
                recognizer.decode_stream(stream)
            return recognizer.get_result(stream).strip()

    def decode_audio_stream(self, protocol, language, model, recognizer, guard, rate, overlap=False):
        stream = recognizer.create_stream()
        resampler = None if rate == RATE else StreamResampler(rate, RATE)
        recorded = []
        frame_count = 0
        stream_frames = 0
        peak = 0
        audible = False
        last_text = ""
        for kind, message in self.stream_messages(protocol):
            if kind is Opcode.TEXT:
                if message != b"end" or not frame_count:
                    protocol.send_close(1008, "Expected audio followed by end")
                else:
                    text = ""
                    if audible:
                        if resampler is not None:
                            remaining = resampler.flush()
                            if remaining:
                                recorded.extend(remaining)
                                stream_frames += len(remaining)
                                stream.accept_waveform(RATE, remaining)
                        tail = tail_silence_frames(model, stream_frames, RATE)
                        stream.accept_waveform(RATE, [0.0] * tail)
                        stream.input_finished()
                        with guard:
                            while recognizer.is_ready(stream):
                                recognizer.decode_stream(stream)
                            text = recognizer.get_result(stream).strip()
                        if overlap or not text:
                            core = extract_energy_core(recorded, RATE)
                            if core is not None:
                                core_text = self.decode_waveform(model, recognizer, guard, core)
                                if core_text:
                                    text = core_text
                        if not text:
                            duration_ms = round(stream_frames * 1000 / RATE)
                            log_asr_failure("empty", f"{language} dur={duration_ms}ms peak={peak}")
                    else:
                        duration_ms = round(frame_count * 1000 / rate)
                        log_asr_failure("quiet", f"{language} dur={duration_ms}ms peak={peak}")
                    protocol.send_text(json.dumps({"type": "final", "text": text},
                                                  ensure_ascii=False).encode())
                    protocol.send_close(1000)
                self.flush_stream(protocol)
                return

            frame_count += len(message) // 2
            if not message or len(message) % 2 or frame_count > rate * 5:
                protocol.send_close(1008, "Expected up to five seconds of PCM16 audio")
                self.flush_stream(protocol)
                return
            samples = array("h", message)
            if sys.byteorder != "little":
                samples.byteswap()
            chunk_peak = max(abs(min(samples)), abs(max(samples)))
            if chunk_peak > peak:
                peak = chunk_peak
            audible = audible or contains_sound(samples, rate)
            waveform = [sample / 32768.0 for sample in samples]
            if resampler is not None:
                waveform = resampler.push(waveform)
            if not waveform:
                continue
            recorded.extend(waveform)
            stream_frames += len(waveform)
            stream.accept_waveform(RATE, waveform)
            with guard:
                if not recognizer.is_ready(stream):
                    continue
                while recognizer.is_ready(stream):
                    recognizer.decode_stream(stream)
                text = recognizer.get_result(stream).strip()
            if text != last_text:
                last_text = text
                protocol.send_text(json.dumps({"type": "partial", "text": text}, ensure_ascii=False).encode())
                self.flush_stream(protocol)


class Server(ThreadingHTTPServer):
    def __init__(self, address, handler, profiles_dir=None):
        # An address with a colon is IPv6, which needs an IPv6 socket to bind.
        self.address_family = socket.AF_INET6 if ":" in address[0] else socket.AF_INET
        self.profiles = ProfileStore(profiles_dir or DEFAULT_PROFILES_DIR)
        super().__init__(address, handler)

    def handle_error(self, request, client_address):
        client = client_address[0] if client_address else "-"
        http_logger.exception("Unhandled error from %s", client)

    def server_bind(self):
        # HTTPServer also looks up the host name, which stalls for seconds on a wildcard address.
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]

    def server_close(self):
        try:
            self.profiles.close()
        finally:
            super().server_close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1", help="address to listen on (default: %(default)s)")
    parser.add_argument("--port", type=int, default=8000, help="port to listen on (default: %(default)s)")
    default_data_dir = os.environ.get("NUMBER_BUDDIES_DATA_DIR") or str(DEFAULT_PROFILES_DIR)
    parser.add_argument(
        "--data-dir",
        default=default_data_dir,
        help="directory where player profile JSON files are stored (default: %(default)s)",
    )
    parser.add_argument(
        "--log-level",
        default="INFO",
        choices=("DEBUG", "INFO", "WARNING", "ERROR"),
        help="logging verbosity (default: %(default)s)",
    )
    arguments = parser.parse_args()
    configure_logging(arguments.log_level)
    configure_asr_failure_log(ASR_LOG_PATH, reset=True)
    with Server((arguments.host, arguments.port), Handler, profiles_dir=arguments.data_dir) as server:
        def handle_sigterm(_signum, _frame):
            threading.Thread(target=server.shutdown, daemon=True).start()

        signal.signal(signal.SIGTERM, handle_sigterm)
        host, port = server.server_address[:2]
        url_host = f"[{host}]" if ":" in host else host
        server_logger.info("Number Buddies is at http://%s:%s", url_host, port)
        server_logger.info("Profiles directory: %s", server.profiles.profiles_dir)
        Handler.voice.status("zh")
        if tts_model_cached("zh"):
            Handler.speaker.status("zh")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
