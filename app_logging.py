"""Unified stdlib logging setup for Number Buddies."""

from __future__ import annotations

import logging
from pathlib import Path
import sys
import threading


APP_LOGGER_NAME = "number_buddies"
LOG_FORMAT = "[%(asctime)s] [%(levelname)s] [%(component)s] %(message)s"
LOG_DATEFMT = "%H:%M:%S"

_CONFIG_LOCK = threading.Lock()


class UnifiedFormatter(logging.Formatter):
    """Render every Number Buddies log record with a consistent timestamp, level, and component."""

    def __init__(self) -> None:
        super().__init__(fmt=LOG_FORMAT, datefmt=LOG_DATEFMT)

    def format(self, record: logging.LogRecord) -> str:
        name = record.name.removeprefix(f"{APP_LOGGER_NAME}.")
        record.component = name.split(".", 1)[0]
        return super().format(record)


class _StderrHandler(logging.StreamHandler):
    """StreamHandler that always targets the current sys.stderr (respects redirection in tests)."""

    @property
    def stream(self):
        return sys.stderr

    @stream.setter
    def stream(self, _value) -> None:
        pass


def configure_logging(level: int | str = logging.INFO) -> logging.Logger:
    """Idempotently initialize the application logger hierarchy."""
    with _CONFIG_LOCK:
        app_logger = logging.getLogger(APP_LOGGER_NAME)
        app_logger.setLevel(level)
        app_logger.propagate = False
        if not any(isinstance(handler, _StderrHandler) for handler in app_logger.handlers):
            handler = _StderrHandler()
            handler.setFormatter(UnifiedFormatter())
            app_logger.addHandler(handler)
        return app_logger


def _ensure_configured() -> logging.Logger:
    app_logger = logging.getLogger(APP_LOGGER_NAME)
    if not app_logger.handlers:
        return configure_logging()
    return app_logger


def get_logger(component: str) -> logging.Logger:
    """Return a configured child logger whose component tag matches the first segment of `component`."""
    _ensure_configured()
    return logging.getLogger(f"{APP_LOGGER_NAME}.{component}")


def configure_asr_failure_log(path: Path | str | None, *, reset: bool = False) -> logging.Logger:
    """Attach (or replace/remove) the file handler for ASR failure events."""
    with _CONFIG_LOCK:
        _ensure_configured()
        failure_logger = logging.getLogger(f"{APP_LOGGER_NAME}.ASR.failures")
        for handler in list(failure_logger.handlers):
            if isinstance(handler, logging.FileHandler):
                failure_logger.removeHandler(handler)
                handler.close()
        if path is not None:
            file_handler = logging.FileHandler(path, mode="w" if reset else "a", encoding="utf-8")
            file_handler.setFormatter(UnifiedFormatter())
            failure_logger.addHandler(file_handler)
        return failure_logger
