# /// script
# requires-python = "==3.12.*"
# dependencies = ["sherpa-onnx==2.0.4", "websockets==16.0"]
# ///
"""Serve Number Buddies and its local streaming Mandarin and English recognizers."""

from array import array
import argparse
from dataclasses import dataclass
import hashlib
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import shutil
import socket
import socketserver
import sys
import tarfile
import tempfile
import threading
import time
from urllib.parse import parse_qs, unquote, urlsplit
from urllib.request import ProxyHandler, build_opener

from websockets.datastructures import Headers
from websockets.frames import Opcode
from websockets.http11 import Request
from websockets.protocol import State
from websockets.server import ServerProtocol


ROOT = Path(__file__).resolve().parent
RESOURCES = ROOT / "resources"
RESOURCE_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
}
CACHE = Path(os.environ.get("XDG_CACHE_HOME") or Path.home() / ".cache") / "number-buddies"
ASR_LOG_PATH = ROOT / "asr_failures.log"
ASR_LOG_LOCK = threading.Lock()
RATE = 16_000
MAX_STREAM_RATE = 192_000
MAX_STREAM_PACKET = MAX_STREAM_RATE  # Half a second of PCM16 at the highest input rate.
MODEL_RELEASE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models"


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
    hotwords_score: float = 2.2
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
            "pause", "resume", "continue", "hint", "give me a hint", "repeat", "show answer", "finish round",
        ),
        hotwords_score=3.0,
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
    print(f"Downloading the {model.label} model ({model.size / 1_000_000:.0f} MB)…", flush=True)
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


def tokenize_hotword(phrase, vocab):
    """Segment a phrase into SentencePiece tokens present in tokens.txt."""
    text = "".join("▁" + word for word in phrase.split())
    length = len(text)
    best = [None] * (length + 1)
    best[0] = []
    for start in range(length):
        if best[start] is None:
            continue
        for end in range(start + 1, min(length, start + 16) + 1):
            piece = text[start:end]
            if piece in vocab:
                candidate = best[start] + [piece]
                if best[end] is None or len(candidate) < len(best[end]):
                    best[end] = candidate
    return None if best[length] is None else " ".join(best[length])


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


def hotwords_file(directory, tokens_name, phrases):
    tok_id = {}
    for line in (directory / tokens_name).read_text(encoding="utf-8").splitlines():
        if line.strip():
            token, index = line.split()
            tok_id[token] = int(index)
    vocab = set(tok_id)
    lines = []
    seen = set()
    for phrase in phrases:
        variants = [phrase]
        # English Kroko Zipformer capitalizes utterance-initial tokens (e.g. "▁N ine", "▁F ive").
        is_ascii_lower = phrase[0].isascii() and phrase[0].islower()
        if is_ascii_lower:
            variants.insert(0, phrase[0].upper() + phrase[1:])
        for variant in variants:
            candidates = [tokenize_hotword(variant, vocab)]
            if is_ascii_lower:
                candidates.append(tokenize_hotword_bpe(variant, tok_id))
            for tokenized in candidates:
                if tokenized and tokenized not in seen:
                    seen.add(tokenized)
                    lines.append(tokenized)
    content = "\n".join(lines) + "\n"
    path = directory / "hotwords.txt"
    if not path.is_file() or path.read_text(encoding="utf-8") != content:
        path.write_text(content, encoding="utf-8")
    return path


def reset_asr_log():
    with ASR_LOG_LOCK:
        ASR_LOG_PATH.write_text("", encoding="utf-8")


def log_asr_failure(message):
    line = f"[{time.strftime('%H:%M:%S')}] {message}"
    with ASR_LOG_LOCK:
        with ASR_LOG_PATH.open("a", encoding="utf-8") as log_file:
            log_file.write(line + "\n")
    print(line, file=sys.stderr, flush=True)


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
            hotwords = hotwords_file(directory, tokens, model.hotwords)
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
            print(f"{MODELS[language].label} unavailable ({language}): {error}", file=sys.stderr, flush=True)
            with self.guard:
                self.state[language] = "unavailable"
        else:
            with self.guard:
                self.recognizers[language] = (recognizer, threading.Lock())
                self.state[language] = "ready"
            print(f"{MODELS[language].label} ready ({language})", flush=True)


class Handler(BaseHTTPRequestHandler):
    voice = Voice()
    stream_slots = threading.BoundedSemaphore(4)

    def response(self, status, body, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The browser can cancel an in-flight request.

    def json(self, response_status, **fields):
        body = json.dumps(fields, ensure_ascii=False).encode()
        self.response(response_status, body, "application/json; charset=utf-8")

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
        else:
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")

    def do_POST(self):
        url = urlsplit(self.path)
        if url.path != "/asr/log":
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 1024:
                raise ValueError("Invalid log body length")
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(data, dict):
                raise ValueError("Expected JSON object")
        except (ValueError, UnicodeDecodeError, OSError):
            self.json(HTTPStatus.BAD_REQUEST, error="Invalid log payload")
            return

        language = data.get("language") if data.get("language") in MODELS else "?"
        context = str(data.get("context", ""))[:40]
        reason = str(data.get("reason", "miss"))[:24]
        transcript = data.get("transcript")
        parsed = data.get("parsed")
        parts = [f"[ASR {reason}]", language]
        if context:
            parts.append(context)
        if isinstance(transcript, str):
            parts.append(f"transcript={transcript[:80]!r}")
        if parsed is not None:
            parts.append(f"parsed={parsed!r}")
        log_asr_failure(" ".join(parts))
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Content-Length", "0")
        self.end_headers()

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

    def stream_audio(self, language, query):
        rates = parse_qs(query, keep_blank_values=True).get("rate", [])
        if len(rates) != 1 or not rates[0].isascii() or not rates[0].isdecimal() or len(rates[0]) > 6:
            self.json(HTTPStatus.BAD_REQUEST, error="Supply the PCM sample rate")
            return
        rate = int(rates[0])
        if not 8000 <= rate <= MAX_STREAM_RATE:
            self.json(HTTPStatus.BAD_REQUEST, error="Unsupported PCM sample rate")
            return
        if self.voice.status(language) != "ready" or not self.stream_slots.acquire(blocking=False):
            self.json(HTTPStatus.SERVICE_UNAVAILABLE, error="Streaming voice is unavailable")
            return

        host = self.headers.get("Host")
        protocol = ServerProtocol(origins=[f"http://{host}", f"https://{host}", None],
                                  max_size=MAX_STREAM_PACKET)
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
                self.decode_audio_stream(protocol, language, MODELS[language], recognizer, guard, rate)
        except OSError:
            pass  # The client stopped listening or stopped sending audio.
        except Exception as error:
            log_asr_failure(f"[ASR error] {language} {error}")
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

    def decode_audio_stream(self, protocol, language, model, recognizer, guard, rate):
        stream = recognizer.create_stream()
        resampler = None if rate == RATE else StreamResampler(rate, RATE)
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
                                stream_frames += len(remaining)
                                stream.accept_waveform(RATE, remaining)
                        tail = tail_silence_frames(model, stream_frames, RATE)
                        stream.accept_waveform(RATE, [0.0] * tail)
                        stream.input_finished()
                        with guard:
                            while recognizer.is_ready(stream):
                                recognizer.decode_stream(stream)
                            text = recognizer.get_result(stream).strip()
                        if not text:
                            duration_ms = round(stream_frames * 1000 / RATE)
                            log_asr_failure(f"[ASR empty] {language} dur={duration_ms}ms peak={peak}")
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
    def __init__(self, address, handler):
        # An address with a colon is IPv6, which needs an IPv6 socket to bind.
        self.address_family = socket.AF_INET6 if ":" in address[0] else socket.AF_INET
        super().__init__(address, handler)

    def server_bind(self):
        # HTTPServer also looks up the host name, which stalls for seconds on a wildcard address.
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1", help="address to listen on (default: %(default)s)")
    parser.add_argument("--port", type=int, default=8000, help="port to listen on (default: %(default)s)")
    arguments = parser.parse_args()
    reset_asr_log()
    with Server((arguments.host, arguments.port), Handler) as server:
        host, port = server.server_address[:2]
        url_host = f"[{host}]" if ":" in host else host
        print(f"Number Buddies is at http://{url_host}:{port}", flush=True)
        Handler.voice.status("zh")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
