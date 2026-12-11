# /// script
# requires-python = "==3.12.*"
# dependencies = ["sherpa-onnx==2.0.4"]
# ///
"""Serve Number Buddies and its local, bilingual SenseVoice recognizers."""

from array import array
import argparse
import hashlib
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import math
import os
from pathlib import Path
import shutil
import socket
import socketserver
import struct
import sys
import tarfile
import tempfile
import threading
from urllib.parse import parse_qs, unquote, urlsplit
from urllib.request import ProxyHandler, build_opener
import wave


ROOT = Path(__file__).resolve().parent
RESOURCES = ROOT / "resources"
RESOURCE_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
}
MODEL_NAME = "sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17"
MODEL_URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{MODEL_NAME}.tar.bz2"
MODEL_SHA256 = "7d1efa2138a65b0b488df37f8b89e3d91a60676e416f515b952358d83dfd347e"
MODEL_BYTES = 163_002_883
MODEL_FILES = {"model.int8.onnx", "tokens.txt"}
CACHE = Path(os.environ.get("XDG_CACHE_HOME") or Path.home() / ".cache") / "number-buddies"
RATE = 16_000
MAX_FRAMES = 5 * RATE
MAX_WAV_BYTES = MAX_FRAMES * 2 + 4096


def model_directory():
    destination = CACHE / MODEL_NAME
    marker = destination / ".verified"
    if (marker.is_file() and marker.read_text() == MODEL_SHA256
            and all((destination / name).is_file() for name in MODEL_FILES)):
        return destination
    if os.environ.get("UV_OFFLINE", "").lower() in {"1", "true"}:
        raise RuntimeError("SenseVoice is missing from the local cache")

    CACHE.mkdir(parents=True, exist_ok=True)
    print("Downloading the SenseVoice INT8 model (163 MB)…", flush=True)
    # ProxyHandler reads the system and environment proxy settings, including HTTPS_PROXY.
    downloader = build_opener(ProxyHandler())
    with tempfile.TemporaryDirectory(dir=CACHE) as temporary:
        staging = Path(temporary)
        archive_path = staging / "model.tar.bz2"
        digest = hashlib.sha256()
        received = 0
        with downloader.open(MODEL_URL, timeout=30) as response, archive_path.open("wb") as archive:
            while chunk := response.read(1024 * 1024):
                received += len(chunk)
                if received > MODEL_BYTES:
                    raise ValueError("Unexpected SenseVoice download size")
                digest.update(chunk)
                archive.write(chunk)
        if received != MODEL_BYTES or digest.hexdigest() != MODEL_SHA256:
            raise ValueError("SenseVoice download did not match the pinned checksum")
        extracted = set()
        with tarfile.open(archive_path, "r:bz2") as archive:
            for member in archive:
                path = Path(member.name)
                if path.parts[:-1] != (MODEL_NAME,) or path.name not in MODEL_FILES:
                    continue
                if not member.isfile() or path.name in extracted:
                    raise ValueError("Invalid model archive")
                with archive.extractfile(member) as source, (staging / path.name).open("wb") as target:
                    shutil.copyfileobj(source, target)
                extracted.add(path.name)
        if extracted != MODEL_FILES:
            raise ValueError("SenseVoice model or tokens not found in the archive")

        destination.mkdir(exist_ok=True)
        for name in MODEL_FILES:
            (staging / name).replace(destination / name)
        (staging / ".verified").write_text(MODEL_SHA256)
        (staging / ".verified").replace(marker)
    return destination


def read_samples(payload):
    if len(payload) < 44 or payload[:4] != b"RIFF" or payload[8:12] != b"WAVE":
        raise ValueError("Expected a PCM16 WAV")
    if struct.unpack_from("<I", payload, 4)[0] != len(payload) - 8:
        raise ValueError("Invalid WAV length")
    try:
        with wave.open(io.BytesIO(payload), "rb") as audio:
            if (audio.getnchannels(), audio.getsampwidth(), audio.getframerate()) != (1, 2, RATE):
                raise ValueError("Expected mono PCM16 at 16 kHz")
            frames = audio.getnframes()
            if frames > MAX_FRAMES:
                raise ValueError("Audio must be no longer than five seconds")
            pcm = audio.readframes(frames)
            if len(pcm) != 2 * frames:
                raise ValueError("Incomplete WAV data")
    except (wave.Error, EOFError, struct.error) as error:
        raise ValueError("Invalid WAV data") from error

    samples = array("h", pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def contains_sound(samples):
    frame_size = RATE // 50
    for start in range(0, len(samples), frame_size):
        frame = samples[start:start + frame_size]
        average = sum(frame) / len(frame)
        energy = sum((sample - average) ** 2 for sample in frame) / len(frame)
        if math.sqrt(energy) >= 100 and max(frame) - min(frame) >= 320:
            return True
    return False


class Voice:
    def __init__(self):
        self.guard = threading.Lock()
        self.model_guard = threading.Lock()
        self.decode_guards = {language: threading.Lock() for language in ("zh", "en")}
        self.state = {}
        self.recognizers = {}
        self.directory = None
        self.model_error = None

    def status(self, language):
        with self.guard:
            if language not in self.state:
                self.state[language] = "loading"
                threading.Thread(target=self.load, args=(language,), daemon=True).start()
            return self.state[language]

    def load(self, language):
        try:
            import sherpa_onnx

            with self.model_guard:
                if self.model_error is not None:
                    raise RuntimeError(self.model_error)
                if self.directory is None:
                    try:
                        self.directory = model_directory()
                    except Exception as error:
                        self.model_error = str(error)
                        raise
            recognizer = sherpa_onnx.OfflineRecognizer.from_sense_voice(
                model=str(self.directory / "model.int8.onnx"),
                tokens=str(self.directory / "tokens.txt"),
                num_threads=2,
                sample_rate=RATE,
                provider="cpu",
                language=language,
                # Preserve Mandarin number words so English speech cannot pass as digits.
                use_itn=language == "en",
            )
            stream = recognizer.create_stream()
            stream.accept_waveform(RATE, [0.0] * (RATE // 2))
            recognizer.decode_stream(stream)
        except Exception as error:
            print(f"Local voice unavailable ({language}): {error}", file=sys.stderr, flush=True)
            with self.guard:
                self.state[language] = "unavailable"
        else:
            with self.guard:
                self.recognizers[language] = recognizer
                self.state[language] = "ready"
            print(f"Local voice ready ({language})", flush=True)

    def recognize(self, language, samples):
        silence = [0.0] * (RATE // 10)
        waveform = silence + [sample / 32768.0 for sample in samples] + silence
        with self.decode_guards[language]:
            recognizer = self.recognizers[language]
            stream = recognizer.create_stream()
            stream.accept_waveform(RATE, waveform)
            recognizer.decode_stream(stream)
            return stream.result.text.strip()


class Handler(BaseHTTPRequestHandler):
    voice = Voice()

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
            pass  # The browser can cancel an in-flight attempt.

    def json(self, response_status, **fields):
        body = json.dumps(fields, ensure_ascii=False).encode()
        self.response(response_status, body, "application/json; charset=utf-8")

    def language(self, query):
        languages = parse_qs(query, keep_blank_values=True).get("language", ["zh"])
        if len(languages) == 1 and languages[0] in ("zh", "en"):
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
        else:
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")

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

    def do_POST(self):
        url = urlsplit(self.path)
        if url.path != "/asr":
            self.json(HTTPStatus.NOT_FOUND, error="Page not found")
            return
        language = self.language(url.query)
        if language is None:
            return
        if self.headers.get_content_type() != "audio/wav":
            self.json(HTTPStatus.UNSUPPORTED_MEDIA_TYPE, error="Send audio/wav")
            return
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            self.json(HTTPStatus.LENGTH_REQUIRED, error="A WAV body length is required")
            return
        if length > MAX_WAV_BYTES:
            self.json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, error="Audio must be no longer than five seconds")
            return
        if length < 44:
            self.json(HTTPStatus.BAD_REQUEST, error="Missing WAV data")
            return
        try:
            self.connection.settimeout(5)
            payload = self.rfile.read(length)
            if len(payload) != length:
                raise ValueError("Incomplete request body")
            samples = read_samples(payload)
        except (ValueError, OSError) as error:
            self.json(HTTPStatus.BAD_REQUEST, error=str(error))
            return

        if not contains_sound(samples):
            self.json(HTTPStatus.OK, text="")
            return
        if self.voice.status(language) != "ready":
            self.json(HTTPStatus.SERVICE_UNAVAILABLE, error="Local voice is still loading or unavailable")
            return
        try:
            transcript = self.voice.recognize(language, samples)
        except Exception as error:
            print(f"Local recognition failed ({language}): {error}", file=sys.stderr, flush=True)
            self.json(HTTPStatus.INTERNAL_SERVER_ERROR, error="Local recognition failed")
            return
        self.json(HTTPStatus.OK, text=transcript)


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
