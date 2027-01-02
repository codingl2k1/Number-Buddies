"""Portable, file-per-profile JSON storage with non-blocking background disk writes."""

from __future__ import annotations

import copy
from dataclasses import dataclass, field
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import threading
import uuid

from app_logging import get_logger


logger = get_logger("ProfileStore")


SCHEMA_VERSION = 1
REWARDS_VERSION = 5
PRACTICE_VERSION = 2
DEFAULT_PLAYER = "default"
DEFAULT_PLAYER_LABELS = ("Default Player", "默认玩家")
PLAYER_LIMIT = 4
VALID_AVATARS = ("bunny", "fox", "panda", "bear", "cat", "frog")
RECENT_ATTEMPT_LIMIT = 300
RECENT_QUESTION_LIMIT = 300
PRACTICE_LANGUAGES = ("en", "zh")
MAX_PROFILE_BODY = 2 * 1024 * 1024  # 2 MiB

NAMED_ID_RE = re.compile(r"^[a-f0-9]{32}$")
UNSAFE_FILENAME_RE = re.compile(r'[\\/:*?"<>|\x00-\x1f]+')
WHITESPACE_RE = re.compile(r"\s+")

TRACK_STAT_KEYS = (
    "totalSolved",
    "bestStreak",
    "roundsCompleted",
    "lagoonSolved",
    "subSolved",
    "zeroOperandSolved",
    "overTenAddSolved",
    "teenSubSolved",
    "crossTenSubSolved",
    "quickSolved",
    "lightningSolved",
)


class ProfileStoreError(Exception):
    """Base error with an HTTP status code for API handlers."""

    def __init__(self, message: str, status: int = 400, payload: dict | None = None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.payload = payload


class ValidationError(ProfileStoreError):
    def __init__(self, message: str):
        super().__init__(message, status=400)


class NotFoundError(ProfileStoreError):
    def __init__(self, message: str = "Profile not found"):
        super().__init__(message, status=404)


class ConflictError(ProfileStoreError):
    def __init__(self, message: str, payload: dict | None = None):
        super().__init__(message, status=409, payload=payload)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def is_valid_profile_id(profile_id: object) -> bool:
    return isinstance(profile_id, str) and (
        profile_id == DEFAULT_PLAYER or bool(NAMED_ID_RE.fullmatch(profile_id))
    )


def new_profile_id() -> str:
    return uuid.uuid4().hex


def safe_non_neg_int(value: object, default: int = 0) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        return default
    return value if value >= 0 else default


def clean_default_name(value: object) -> str:
    name = value.strip() if isinstance(value, str) else ""
    if any(label.lower() == name.lower() for label in DEFAULT_PLAYER_LABELS):
        return ""
    return name


def valid_avatar(value: object, fallback: str = VALID_AVATARS[0]) -> str:
    return value if isinstance(value, str) and value in VALID_AVATARS else fallback


def normalize_track_stats(raw: object) -> dict[str, int]:
    source = raw if isinstance(raw, dict) else {}
    return {key: safe_non_neg_int(source.get(key)) for key in TRACK_STAT_KEYS}


def normalize_track(raw: object, *, seasonal_year: int | None = None) -> dict:
    source = raw if isinstance(raw, dict) else {}
    track: dict = {
        "stars": safe_non_neg_int(source.get("stars")),
        "stats": normalize_track_stats(source.get("stats")),
    }
    if seasonal_year is not None:
        raw_year = source.get("year")
        year = raw_year if (isinstance(raw_year, int) and not isinstance(raw_year, bool)) else seasonal_year
        track["year"] = year
    return track


def default_rewards(year: int | None = None) -> dict:
    return normalize_rewards(None, year=year)


def normalize_rewards(raw: object, year: int | None = None) -> dict:
    current_year = year if year is not None else datetime.now().year
    raw = raw if isinstance(raw, dict) else {}
    version = raw.get("version")
    if isinstance(version, int) and not isinstance(version, bool) and version > REWARDS_VERSION:
        # Preserve future reward schema versions untouched.
        return copy.deepcopy(raw)
    if version != REWARDS_VERSION:
        raw = {}

    raw_tracks = raw.get("tracks") if isinstance(raw.get("tracks"), dict) else {}
    tracks: dict[str, dict] = {
        "zh": normalize_track(raw_tracks.get("zh")),
        "en": normalize_track(raw_tracks.get("en")),
        "christmas": normalize_track(raw_tracks.get("christmas"), seasonal_year=current_year),
    }
    # Preserve additional future album tracks (e.g., "boys").
    for key, value in raw_tracks.items():
        if key != "quanzhou" and key not in tracks and isinstance(key, str) and isinstance(value, dict):
            tracks[key] = copy.deepcopy(value)

    raw_scene_tracks = raw.get("sceneTracks") if isinstance(raw.get("sceneTracks"), dict) else {}
    scene_tracks = {
        scene: normalize_track(track)
        for scene, track in raw_scene_tracks.items()
        if isinstance(scene, str) and isinstance(track, dict)
    }
    legacy_quanzhou = raw_tracks.get("quanzhou")
    if "quanzhou" not in scene_tracks and isinstance(legacy_quanzhou, dict):
        scene_tracks["quanzhou"] = normalize_track(legacy_quanzhou)

    raw_stickers = raw.get("stickers") if isinstance(raw.get("stickers"), dict) else {}
    raw_unlocked = raw_stickers.get("unlocked") if isinstance(raw_stickers.get("unlocked"), list) else []
    raw_placed = raw_stickers.get("placed") if isinstance(raw_stickers.get("placed"), list) else []
    unlocked = list(dict.fromkeys(item for item in raw_unlocked if isinstance(item, str) and item))
    unlocked_set = set(unlocked)
    placed = list(dict.fromkeys(item for item in raw_placed if isinstance(item, str) and item in unlocked_set))

    stickers = {"unlocked": unlocked, "placed": placed}
    for key, value in raw_stickers.items():
        if key not in stickers and key != "quanzhouClaimAnswers":
            stickers[key] = copy.deepcopy(value)

    result: dict = {
        "version": REWARDS_VERSION,
        "tracks": tracks,
        "sceneTracks": scene_tracks,
        "stickers": stickers,
    }
    for key, value in raw.items():
        if key not in result:
            result[key] = copy.deepcopy(value)
    return result


def default_practice(revision: int = 0) -> dict:
    return {
        "version": PRACTICE_VERSION,
        "revision": revision,
        "facts": {},
        "recentAttempts": [],
        "recentQuestions": {language: [] for language in PRACTICE_LANGUAGES},
    }


def merge_recent_questions(history: dict, questions: list) -> None:
    """Keep the latest completed questions per language, including after a retried PATCH."""
    for language in PRACTICE_LANGUAGES:
        by_id = {item["id"]: item for item in history[language]}
        for question in questions:
            if question["language"] == language:
                by_id.setdefault(question["id"], copy.deepcopy(question))
        ordered = sorted(by_id.values(), key=lambda item: (item["at"], item["id"]))
        history[language] = ordered[-RECENT_QUESTION_LIMIT:]


def valid_answer_counts(question: dict) -> bool:
    return (
        type(question.get("answerCount")) is int
        and type(question.get("wrongAnswerCount")) is int
        and 0 <= question["wrongAnswerCount"] <= question["answerCount"]
    )


def valid_recent_question(question: object) -> bool:
    return (
        isinstance(question, dict)
        and isinstance(question.get("id"), str) and bool(question["id"])
        and question.get("language") in PRACTICE_LANGUAGES
        and isinstance(question.get("factKey"), str)
        and re.fullmatch(r"[+-]:\d+:\d+", question["factKey"]) is not None
        and isinstance(question.get("at"), int) and not isinstance(question["at"], bool)
        and question["at"] >= 0
        and question.get("input") in ("voice", "keyboard", None)
        and all(question.get(key) is None or isinstance(question[key], bool)
                for key in ("firstCorrect", "helped", "voiceFallback", "answerCountsIncomplete"))
        and ((question.get("answerCount") is None and question.get("wrongAnswerCount") is None)
             or valid_answer_counts(question))
        and (question.get("responseMs") is None or (
            isinstance(question["responseMs"], int)
            and not isinstance(question["responseMs"], bool)
            and question["responseMs"] >= 0
        ))
        and question.get("outcome") in ("answered", "revealed", "timedOut", "ended", "unknown")
    )


def recover_recent_questions(attempts: list) -> list[dict]:
    """Recover question summaries from saved, language-tagged numeric attempts."""
    groups: dict[tuple[str, int, str], list[dict]] = {}
    for attempt in attempts:
        if not isinstance(attempt, dict):
            continue
        round_id = attempt.get("roundId")
        number = attempt.get("question")
        language = attempt.get("language")
        if not isinstance(round_id, str) or not round_id or type(number) is not int or language not in PRACTICE_LANGUAGES:
            continue
        groups.setdefault((round_id, number, language), []).append(attempt)

    questions = []
    for (round_id, number, language), group in groups.items():
        group = [attempt for attempt in group if type(attempt.get("try")) is int and attempt["try"] > 0
                 and type(attempt.get("at")) is int]
        if not group:
            continue
        group.sort(key=lambda attempt: (attempt["try"], attempt["at"]))
        first = group[0]
        last_answer = next((attempt for attempt in reversed(group)
                            if isinstance(attempt.get("correct"), bool)
                            and attempt.get("input") in ("keyboard", "voice")), None)
        answered = any(attempt.get("correct") is True for attempt in group)
        hinted = any(attempt.get("hint") for attempt in group) or (
            answered and any(attempt.get("correct") is False for attempt in group)
        )
        first_correct = None
        if first["try"] == 1 and first.get("input") in ("keyboard", "voice"):
            first_correct = first.get("correct") if isinstance(first.get("correct"), bool) else None
        response_ms = first.get("activeMs") if first_correct is not None else None
        if type(response_ms) is not int or response_ms < 0:
            response_ms = None
        elif first.get("duringPrompt"):
            response_ms = 0
        voice_used = any(attempt.get("input") == "voice" for attempt in group)
        keyboard_used = any(attempt.get("input") == "keyboard" for attempt in group)
        question = {
            key: first[key] for key in ("shownAt", "source", "pace", "difficulty", "broadcast") if key in first
        }
        question.update({
            "id": f"{round_id}:{number}",
            "roundId": round_id,
            "question": number,
            "language": language,
            "factKey": first.get("factKey"),
            "at": max(attempt["at"] for attempt in group),
            "input": "voice" if voice_used else "keyboard" if keyboard_used else None,
            "firstCorrect": first_correct,
            # The attempt index counts all answers up to this response. Every
            # preceding answer was wrong because a correct answer ends the question.
            "answerCount": last_answer["try"] if last_answer is not None else 0,
            "wrongAnswerCount": last_answer["try"] - int(last_answer["correct"]) if last_answer is not None else 0,
            "helped": True if hinted else False if answered else None,
            "responseMs": response_ms,
            "voiceFallback": None,
            "outcome": "answered" if answered else "unknown",
        })
        if last_answer is None:
            question["answerCountsIncomplete"] = True
        if valid_recent_question(question):
            questions.append(question)
    return questions


def recover_question_answers(history: dict, attempts: list) -> None:
    """Recover answer totals from older histories without losing already recorded counts."""
    recovered = {
        (item["language"], item["id"], item["factKey"]): item
        for item in recover_recent_questions(attempts)
    }
    for language in PRACTICE_LANGUAGES:
        for question in history[language]:
            saved = recovered.get((language, question["id"], question["factKey"]))
            if question.get("firstCorrect") is None and saved is not None and saved["firstCorrect"] is not None:
                question["firstCorrect"] = saved["firstCorrect"]
            if valid_answer_counts(question) and not question.get("answerCountsIncomplete"):
                continue

            # An older summary still proves at least one wrong or correct answer,
            # even after the detailed attempts have rotated out of the buffer.
            wrong = int(question.get("firstCorrect") is False)
            correct = int(question.get("firstCorrect") is True or question.get("outcome") == "answered")
            if saved is not None:
                wrong = max(wrong, saved["wrongAnswerCount"])
                correct = max(correct, saved["answerCount"] - saved["wrongAnswerCount"])
                incomplete = bool(saved.get("answerCountsIncomplete")) or wrong + correct != saved["answerCount"]
            else:
                incomplete = question.get("firstCorrect") is not True and (question.get("input") is not None or wrong + correct > 0)
            if valid_answer_counts(question):
                previous_wrong = question["wrongAnswerCount"]
                previous_correct = question["answerCount"] - previous_wrong
                incomplete = incomplete or previous_wrong > wrong or previous_correct > correct
                wrong = max(wrong, previous_wrong)
                correct = max(correct, previous_correct)
            question["answerCount"] = wrong + correct
            question["wrongAnswerCount"] = wrong
            if incomplete:
                question["answerCountsIncomplete"] = True
            else:
                question.pop("answerCountsIncomplete", None)


def normalize_practice(raw: object) -> dict:
    if not isinstance(raw, dict):
        return default_practice()
    version = raw.get("version")
    if isinstance(version, int) and not isinstance(version, bool) and version > PRACTICE_VERSION:
        # Preserve future practice versions intact.
        return copy.deepcopy(raw)
    if type(version) is not int or version not in (1, PRACTICE_VERSION):
        return default_practice()
    revision = safe_non_neg_int(raw.get("revision"))
    facts = raw.get("facts") if isinstance(raw.get("facts"), dict) else {}
    attempts = raw.get("recentAttempts") if isinstance(raw.get("recentAttempts"), list) else []
    if len(attempts) > RECENT_ATTEMPT_LIMIT:
        attempts = attempts[-RECENT_ATTEMPT_LIMIT:]
    history = {language: [] for language in PRACTICE_LANGUAGES}
    if version == 1:
        # The old lifetime counters combined languages, and reveal/timeout events
        # without numeric attempts had no language. Preserve those counters and
        # only recover question-level details that the saved attempts support.
        merge_recent_questions(history, recover_recent_questions(attempts))
        revision += 1
    else:
        saved_history = raw.get("recentQuestions")
        if isinstance(saved_history, dict):
            for language in PRACTICE_LANGUAGES:
                items = saved_history.get(language)
                if isinstance(items, list):
                    valid = [item for item in items if valid_recent_question(item) and item["language"] == language]
                    merge_recent_questions(history, valid)
        recover_question_answers(history, attempts)
    return {
        "version": PRACTICE_VERSION,
        "revision": revision,
        "facts": copy.deepcopy(facts),
        "recentAttempts": copy.deepcopy(attempts),
        "recentQuestions": history,
    }


def practice_was_migrated(raw: object, normalized: dict) -> bool:
    if not isinstance(raw, dict) or type(raw.get("version")) is not int:
        return False
    return raw["version"] == 1 or (
        raw["version"] == PRACTICE_VERSION and raw.get("recentQuestions") != normalized.get("recentQuestions")
    )


def default_profile_doc(
    profile_id: str = DEFAULT_PLAYER,
    *,
    name: str = "",
    avatar: str = VALID_AVATARS[0],
    now: str | None = None,
) -> dict:
    timestamp = now or utc_now_iso()
    is_default = profile_id == DEFAULT_PLAYER
    clean_name = clean_default_name(name) if is_default else (name.strip() if isinstance(name, str) else "")
    return {
        "schemaVersion": SCHEMA_VERSION,
        "id": profile_id,
        "meta": {
            "revision": 0,
            "createdAt": timestamp,
            "updatedAt": timestamp,
        },
        "profile": {
            "name": clean_name,
            "avatar": valid_avatar(avatar),
            "isDefault": is_default,
        },
        "rewards": default_rewards(),
        "practice": default_practice(),
        "extensions": {},
    }


def normalize_profile_doc(raw: object, *, fallback_id: str | None = None) -> dict:
    if not isinstance(raw, dict):
        raise ValidationError("Profile must be a JSON object")
    profile_id = raw.get("id")
    if not profile_id and fallback_id is not None:
        profile_id = fallback_id
    if not is_valid_profile_id(profile_id):
        raise ValidationError("Invalid profile id")

    is_default = profile_id == DEFAULT_PLAYER
    now = utc_now_iso()

    raw_meta = raw.get("meta") if isinstance(raw.get("meta"), dict) else {}
    created_at = raw_meta.get("createdAt") if isinstance(raw_meta.get("createdAt"), str) and raw_meta["createdAt"] else now
    updated_at = raw_meta.get("updatedAt") if isinstance(raw_meta.get("updatedAt"), str) and raw_meta["updatedAt"] else created_at
    meta = {
        "revision": safe_non_neg_int(raw_meta.get("revision")),
        "createdAt": created_at,
        "updatedAt": updated_at,
    }
    for key, value in raw_meta.items():
        if key not in meta:
            meta[key] = copy.deepcopy(value)

    raw_profile = raw.get("profile") if isinstance(raw.get("profile"), dict) else {}
    raw_name = raw_profile.get("name")
    if is_default:
        name = clean_default_name(raw_name)
    else:
        name = raw_name.strip() if isinstance(raw_name, str) else ""
        if not name:
            raise ValidationError("Named profile must have a non-empty name")
    profile_block: dict = {
        "name": name,
        "avatar": valid_avatar(raw_profile.get("avatar")),
        "isDefault": is_default,
    }
    for key, value in raw_profile.items():
        if key not in profile_block:
            profile_block[key] = copy.deepcopy(value)

    raw_schema = raw.get("schemaVersion")
    schema_version = (
        raw_schema
        if isinstance(raw_schema, int) and not isinstance(raw_schema, bool) and raw_schema >= SCHEMA_VERSION
        else SCHEMA_VERSION
    )

    extensions = copy.deepcopy(raw.get("extensions")) if isinstance(raw.get("extensions"), dict) else {}

    raw_practice = raw.get("practice")
    practice = normalize_practice(raw_practice)
    if practice_was_migrated(raw_practice, practice):
        meta["revision"] += 1
        meta["updatedAt"] = now
    doc: dict = {
        "schemaVersion": schema_version,
        "id": profile_id,
        "meta": meta,
        "profile": profile_block,
        "rewards": normalize_rewards(raw.get("rewards")),
        "practice": practice,
        "extensions": extensions,
    }
    # Preserve unknown top-level keys for forward compatibility.
    for key, value in raw.items():
        if key not in doc:
            doc[key] = copy.deepcopy(value)
    return doc


def profile_filename(profile_id: str, name: str) -> str:
    if profile_id == DEFAULT_PLAYER:
        return "default.json"
    cleaned = UNSAFE_FILENAME_RE.sub("-", name.strip())
    cleaned = WHITESPACE_RE.sub("-", cleaned)
    cleaned = re.sub(r"-{2,}", "-", cleaned).strip(".-")
    slug = cleaned[:32].rstrip(".-") or "player"
    return f"{slug}-{profile_id[:8]}.json"


def _is_scalar(value: object) -> bool:
    return value is None or isinstance(value, (bool, int, float, str))


def _is_compact_leaf(value: object, path: tuple[str, ...]) -> bool:
    if _is_scalar(value):
        return True
    if isinstance(value, list):
        if not value:
            return True
        # Compact scalar arrays like sticker IDs.
        if all(_is_scalar(item) for item in value):
            return True
        return False
    if isinstance(value, dict):
        if not value:
            return True
        # Keep timing pace objects and individual recentAttempt records on single lines.
        if len(path) >= 1 and path[-1] == "recentAttempts[]":
            return True
        if len(path) >= 2 and path[-2] == "recentQuestions":
            return True
        if len(path) >= 5 and path[0] == "practice" and path[1] == "facts" and path[3] == "timing":
            return True
        return False
    return False


def _format_value(value: object, indent: int, path: tuple[str, ...]) -> str:
    if _is_compact_leaf(value, path):
        return json.dumps(value, ensure_ascii=False, separators=(", ", ": "))

    pad = " " * indent
    child_pad = " " * (indent + 2)

    if isinstance(value, list):
        item_path = (*path[:-1], f"{path[-1]}[]") if path else ("[]",)
        items = [f"{child_pad}{_format_value(item, indent + 2, item_path)}" for item in value]
        return "[\n" + ",\n".join(items) + f"\n{pad}]"

    if isinstance(value, dict):
        entries = []
        for key, item in value.items():
            encoded_key = json.dumps(key, ensure_ascii=False)
            formatted_item = _format_value(item, indent + 2, (*path, key))
            entries.append(f"{child_pad}{encoded_key}: {formatted_item}")
        return "{\n" + ",\n".join(entries) + f"\n{pad}}}"

    return json.dumps(value, ensure_ascii=False)


def format_profile_json(data: dict) -> str:
    """Format a profile document as human-readable compact-leaf RFC 8259 JSON."""
    return _format_value(data, 0, ()) + "\n"


def profile_summary(doc: dict, *, file_name: str, exists_on_disk: bool) -> dict:
    rewards = doc.get("rewards") if isinstance(doc.get("rewards"), dict) else {}
    tracks = rewards.get("tracks") if isinstance(rewards.get("tracks"), dict) else {}
    # Older reward layouts can still include a copy of Quanzhou stars under tracks.
    total_stars = sum(
        safe_non_neg_int(track.get("stars"))
        for album, track in tracks.items()
        if album != "quanzhou" and isinstance(track, dict)
    )
    stickers = rewards.get("stickers") if isinstance(rewards.get("stickers"), dict) else {}
    unlocked = stickers.get("unlocked") if isinstance(stickers.get("unlocked"), list) else []
    placed = stickers.get("placed") if isinstance(stickers.get("placed"), list) else []
    meta = doc.get("meta") if isinstance(doc.get("meta"), dict) else {}
    profile = doc.get("profile") if isinstance(doc.get("profile"), dict) else {}
    return {
        "id": doc["id"],
        "name": profile.get("name", ""),
        "avatar": valid_avatar(profile.get("avatar")),
        "isDefault": doc["id"] == DEFAULT_PLAYER,
        "revision": safe_non_neg_int(meta.get("revision")),
        "existsOnDisk": exists_on_disk,
        "fileName": file_name,
        "updatedAt": meta.get("updatedAt", ""),
        "summary": {
            "totalStars": total_stars,
            "stickersUnlocked": len(unlocked),
            "stickersPlaced": len(placed),
        },
    }


@dataclass
class _Entry:
    profile_id: str
    path: Path
    data: dict
    mtime_ns: int | None = None
    size: int | None = None
    exists_on_disk: bool = False
    dirty: bool = False
    deleted: bool = False
    last_write_error: str | None = None
    lock: threading.RLock = field(default_factory=threading.RLock)
    io_lock: threading.Lock = field(default_factory=threading.Lock)


class ProfileStore:
    """Thread-safe, stat-cached, portable file-per-profile store with background disk writer."""

    def __init__(self, profiles_dir: Path | str):
        self.profiles_dir = Path(profiles_dir).resolve()
        self.profiles_dir.mkdir(parents=True, exist_ok=True)
        self._dir_lock = threading.RLock()
        self._entries: dict[str, _Entry] = {}
        self._warned_collisions: set[tuple[str, str]] = set()
        self._dirty_event = threading.Event()
        self._stop_event = threading.Event()
        self._closed = False
        self._writer = threading.Thread(target=self._writer_loop, name="profile-writer", daemon=True)
        self._writer.start()

    def _safe_path(self, filename: str) -> Path:
        resolved = (self.profiles_dir / filename).resolve()
        if not resolved.is_relative_to(self.profiles_dir) or resolved.parent != self.profiles_dir:
            raise ValidationError("Invalid profile filename")
        return resolved

    def _write_temp_file(self, target_path: Path, content: str) -> Path:
        self.profiles_dir.mkdir(parents=True, exist_ok=True)
        tmp_name = f".{target_path.name}.{os.getpid()}.{threading.get_ident()}.tmp"
        tmp_path = self._safe_path(tmp_name)
        encoded = content.encode("utf-8")
        try:
            with tmp_path.open("wb") as handle:
                handle.write(encoded)
                handle.flush()
                os.fsync(handle.fileno())
            return tmp_path
        except BaseException:
            try:
                tmp_path.unlink(missing_ok=True)
            except OSError:
                pass
            raise

    def _rename_target_path(self, profile_id: str, new_name: str, current_path: Path) -> Path:
        if profile_id == DEFAULT_PLAYER:
            return current_path
        desired = self._safe_path(profile_filename(profile_id, new_name))
        if desired == current_path:
            return current_path
        for pid, other in self._entries.items():
            if pid != profile_id and other.path == desired:
                return current_path
        return desired

    def _flush_entry(self, entry: _Entry, *, target_path: Path | None = None) -> None:
        with entry.lock:
            if not entry.dirty or entry.deleted:
                return
            snapshot = copy.deepcopy(entry.data)
            planned_path = target_path or entry.path
            written_rev = safe_non_neg_int(snapshot.get("meta", {}).get("revision"))

        formatted = format_profile_json(snapshot)
        tmp_path = None
        try:
            tmp_path = self._write_temp_file(planned_path, formatted)
            with entry.io_lock:
                with entry.lock:
                    if entry.deleted:
                        tmp_path.unlink(missing_ok=True)
                        tmp_path = None
                        return
                    old_path = entry.path
                    dest = target_path or old_path

                if old_path != dest and old_path.exists() and dest.exists() and old_path.samefile(dest):
                    os.replace(tmp_path, old_path)
                    tmp_path = None
                    os.rename(old_path, dest)
                else:
                    os.replace(tmp_path, dest)
                    tmp_path = None
                    if old_path != dest:
                        try:
                            old_path.unlink(missing_ok=True)
                        except OSError:
                            pass
                st = dest.stat()

                with entry.lock:
                    if entry.deleted:
                        return
                    entry.path = dest
                    entry.mtime_ns = st.st_mtime_ns
                    entry.size = st.st_size
                    entry.exists_on_disk = True
                    entry.last_write_error = None
                    current_rev = safe_non_neg_int(entry.data.get("meta", {}).get("revision"))
                    if current_rev == written_rev:
                        entry.dirty = False
        except OSError as error:
            if tmp_path is not None:
                try:
                    tmp_path.unlink(missing_ok=True)
                except OSError:
                    pass
            with entry.lock:
                entry.last_write_error = str(error)
            logger.error("Failed to write %s: %s", planned_path, error)
            raise

    def _writer_loop(self) -> None:
        while not self._stop_event.is_set():
            self._dirty_event.wait(timeout=1.0)
            self._dirty_event.clear()
            if self._stop_event.is_set():
                break
            self._flush_dirty_pass()

    def _flush_dirty_pass(self) -> bool:
        with self._dir_lock:
            dirty_entries = [entry for entry in self._entries.values() if entry.dirty]
        had_error = False
        for entry in dirty_entries:
            try:
                self._flush_entry(entry)
            except OSError:
                had_error = True
        return not had_error

    def flush_all(self) -> None:
        """Synchronously flush all dirty profiles to disk."""
        for _ in range(4):
            with self._dir_lock:
                dirty_entries = [entry for entry in self._entries.values() if entry.dirty]
            if not dirty_entries:
                return
            for entry in dirty_entries:
                self._flush_entry(entry)

    def flush_profile(self, profile_id: str) -> None:
        with self._dir_lock:
            entry = self._entries.get(profile_id)
        if entry is not None:
            self._flush_entry(entry)

    def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        self._stop_event.set()
        self._dirty_event.set()
        if self._writer.is_alive():
            self._writer.join(timeout=5.0)
        try:
            self.flush_all()
        except OSError:
            pass

    def _entry_priority(self, path: Path, doc: dict, mtime_ns: int) -> tuple:
        is_canonical_default = 1 if (doc["id"] == DEFAULT_PLAYER and path.name == "default.json") else 0
        meta = doc.get("meta", {})
        return (
            is_canonical_default,
            safe_non_neg_int(meta.get("revision")),
            str(meta.get("updatedAt", "")),
            mtime_ns,
            path.name,
        )

    def _scan_directory(self) -> None:
        """Refresh in-memory cache from data/profiles/*.json using stat() checks."""
        with self._dir_lock:
            if not self.profiles_dir.exists():
                self.profiles_dir.mkdir(parents=True, exist_ok=True)

            by_path: dict[Path, _Entry] = {entry.path: entry for entry in self._entries.values()}
            discovered: dict[str, tuple[_Entry, tuple]] = {}
            seen_paths: set[Path] = set()

            try:
                dir_entries = sorted(os.scandir(self.profiles_dir), key=lambda item: item.name)
            except OSError as error:
                logger.error("Failed to scan %s: %s", self.profiles_dir, error)
                return

            for dir_entry in dir_entries:
                name = dir_entry.name
                if name.startswith(".") or not name.endswith(".json"):
                    continue
                try:
                    if not dir_entry.is_file():
                        continue
                    path = Path(dir_entry.path).resolve()
                    if not path.is_relative_to(self.profiles_dir):
                        continue
                    st = dir_entry.stat()
                except OSError:
                    continue

                seen_paths.add(path)
                existing = by_path.get(path)
                if existing is not None:
                    with existing.lock:
                        if existing.dirty:
                            # Keep authoritative in-memory dirty entry untouched.
                            priority = self._entry_priority(path, existing.data, st.st_mtime_ns)
                            discovered[existing.profile_id] = (existing, priority)
                            continue
                        if existing.mtime_ns == st.st_mtime_ns and existing.size == st.st_size:
                            priority = self._entry_priority(path, existing.data, st.st_mtime_ns)
                            prior = discovered.get(existing.profile_id)
                            if prior is None or priority > prior[1]:
                                discovered[existing.profile_id] = (existing, priority)
                            continue

                # File is new or externally modified: read & parse.
                try:
                    raw_text = path.read_text(encoding="utf-8")
                    raw_data = json.loads(raw_text)
                    assigned_id = None
                    if isinstance(raw_data, dict) and not raw_data.get("id") and path.name != "default.json":
                        assigned_id = new_profile_id()
                    doc = normalize_profile_doc(raw_data, fallback_id=assigned_id)
                    raw_practice = raw_data.get("practice")
                    needs_write = assigned_id is not None or practice_was_migrated(raw_practice, doc["practice"])
                except (OSError, UnicodeDecodeError, json.JSONDecodeError, ProfileStoreError) as error:
                    logger.warning("Skipping invalid profile file %s: %s", path.name, error)
                    continue

                profile_id = doc["id"]
                priority = self._entry_priority(path, doc, st.st_mtime_ns)
                prior = discovered.get(profile_id)
                if prior is not None:
                    winner_entry, winner_priority = prior
                    if priority > winner_priority:
                        ignored_name = winner_entry.path.name
                        kept_name = path.name
                        candidate = _Entry(
                            profile_id=profile_id,
                            path=path,
                            data=doc,
                            mtime_ns=st.st_mtime_ns,
                            size=st.st_size,
                            exists_on_disk=True,
                            dirty=needs_write,
                        )
                        discovered[profile_id] = (candidate, priority)
                        if needs_write:
                            self._dirty_event.set()
                    else:
                        ignored_name = path.name
                        kept_name = winner_entry.path.name
                    warn_key = (profile_id, ignored_name)
                    if warn_key not in self._warned_collisions:
                        self._warned_collisions.add(warn_key)
                        logger.warning(
                            "Duplicate profile id %r: using %s, ignoring %s",
                            profile_id,
                            kept_name,
                            ignored_name,
                        )
                    continue

                entry = _Entry(
                    profile_id=profile_id,
                    path=path,
                    data=doc,
                    mtime_ns=st.st_mtime_ns,
                    size=st.st_size,
                    exists_on_disk=True,
                    dirty=needs_write,
                )
                discovered[profile_id] = (entry, priority)
                if needs_write:
                    self._dirty_event.set()

            # Preserve any in-memory dirty entries whose file hasn't hit disk yet.
            new_map: dict[str, _Entry] = {pid: pair[0] for pid, pair in discovered.items()}
            for pid, entry in self._entries.items():
                if pid not in new_map and entry.dirty:
                    new_map[pid] = entry
            self._entries = new_map

    def _existing_names_lower(self, *, exclude_id: str | None = None, include_default_labels: bool = True) -> set[str]:
        names: set[str] = set()
        if include_default_labels:
            for label in DEFAULT_PLAYER_LABELS:
                names.add(label.lower())
        for pid, entry in self._entries.items():
            if pid == exclude_id:
                continue
            with entry.lock:
                name = entry.data.get("profile", {}).get("name", "")
            if isinstance(name, str) and name.strip():
                names.add(name.strip().lower())
        return names

    def list_profiles(self) -> list[dict]:
        self._scan_directory()
        with self._dir_lock:
            summaries: list[dict] = []
            default_entry = self._entries.get(DEFAULT_PLAYER)
            if default_entry is not None:
                with default_entry.lock:
                    summaries.append(
                        profile_summary(
                            default_entry.data,
                            file_name=default_entry.path.name,
                            exists_on_disk=default_entry.exists_on_disk,
                        )
                    )
            else:
                virtual = default_profile_doc(DEFAULT_PLAYER)
                summaries.append(profile_summary(virtual, file_name="default.json", exists_on_disk=False))

            named_entries = [
                entry for pid, entry in self._entries.items() if pid != DEFAULT_PLAYER
            ]
            named_entries.sort(key=lambda item: (item.data.get("meta", {}).get("createdAt", ""), item.profile_id))
            for entry in named_entries:
                with entry.lock:
                    summaries.append(
                        profile_summary(
                            entry.data,
                            file_name=entry.path.name,
                            exists_on_disk=entry.exists_on_disk,
                        )
                    )
            return summaries

    def get_profile(self, profile_id: str) -> tuple[dict, bool, str]:
        """Return (doc_copy, exists_on_disk, file_name)."""
        if not is_valid_profile_id(profile_id):
            raise ValidationError("Invalid profile id")
        self._scan_directory()
        with self._dir_lock:
            entry = self._entries.get(profile_id)
        if entry is None:
            if profile_id == DEFAULT_PLAYER:
                return default_profile_doc(DEFAULT_PLAYER), False, "default.json"
            raise NotFoundError("Profile not found")
        with entry.lock:
            return copy.deepcopy(entry.data), entry.exists_on_disk, entry.path.name

    def create_profile(self, *, name: str, avatar: str, profile_id: str | None = None) -> dict:
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("Enter a player name")
        clean_name = name.strip()
        if avatar not in VALID_AVATARS:
            raise ValidationError("Invalid avatar")
        if profile_id is not None:
            if profile_id == DEFAULT_PLAYER or not is_valid_profile_id(profile_id):
                raise ValidationError("Invalid profile id")
        else:
            profile_id = new_profile_id()

        self._scan_directory()
        with self._dir_lock:
            named_count = sum(1 for pid in self._entries if pid != DEFAULT_PLAYER)
            if named_count + 1 >= PLAYER_LIMIT:
                raise ConflictError(f"The {PLAYER_LIMIT}-player limit has been reached")
            if profile_id in self._entries:
                raise ConflictError("Profile id already exists")
            used_names = self._existing_names_lower(include_default_labels=True)
            if clean_name.lower() in used_names:
                raise ConflictError("That player name is already in use")

            doc = default_profile_doc(profile_id, name=clean_name, avatar=avatar)
            doc["meta"]["revision"] = 1
            path = self._safe_path(profile_filename(profile_id, clean_name))
            entry = _Entry(profile_id=profile_id, path=path, data=doc, dirty=True)
            self._entries[profile_id] = entry
            try:
                self._flush_entry(entry)
            except OSError as error:
                self._entries.pop(profile_id, None)
                raise ProfileStoreError(f"Could not save profile: {error}", status=500) from error
            return copy.deepcopy(entry.data)

    def upsert_profile(self, profile_id: str, raw_doc: dict) -> tuple[dict, bool]:
        """Insert or replace a full profile document. Returns (doc_copy, created)."""
        if not is_valid_profile_id(profile_id):
            raise ValidationError("Invalid profile id")
        if not isinstance(raw_doc, dict):
            raise ValidationError("Profile must be a JSON object")

        payload = dict(raw_doc)
        payload["id"] = profile_id
        doc = normalize_profile_doc(payload)

        self._scan_directory()
        with self._dir_lock:
            existing = self._entries.get(profile_id)
            if existing is not None:
                with existing.lock:
                    previous_data = existing.data
                    previous_dirty = existing.dirty
                    old_name = previous_data.get("profile", {}).get("name", "")
                    next_rev = max(
                        safe_non_neg_int(previous_data.get("meta", {}).get("revision")) + 1,
                        safe_non_neg_int(doc.get("meta", {}).get("revision")),
                    )
                    doc["meta"]["revision"] = next_rev
                    doc["meta"]["updatedAt"] = utc_now_iso()
                    existing.data = doc
                    existing.dirty = True
                    desired_path = (
                        self._rename_target_path(profile_id, doc["profile"]["name"], existing.path)
                        if doc["profile"]["name"] != old_name
                        else existing.path
                    )
                try:
                    self._flush_entry(existing, target_path=desired_path)
                except OSError as error:
                    with existing.lock:
                        existing.data = previous_data
                        existing.dirty = previous_dirty
                    raise ProfileStoreError(f"Could not save profile: {error}", status=500) from error
                return copy.deepcopy(doc), False

            doc["meta"]["revision"] = max(1, safe_non_neg_int(doc.get("meta", {}).get("revision")))
            doc["meta"]["updatedAt"] = utc_now_iso()
            filename = profile_filename(profile_id, doc["profile"]["name"])
            path = self._safe_path(filename)
            entry = _Entry(profile_id=profile_id, path=path, data=doc, dirty=True)
            self._entries[profile_id] = entry
            try:
                self._flush_entry(entry)
            except OSError as error:
                self._entries.pop(profile_id, None)
                raise ProfileStoreError(f"Could not save profile: {error}", status=500) from error
            return copy.deepcopy(doc), True

    def _apply_patch_locked(self, profile_id: str, entry: _Entry, patch: dict, profile_patch: dict | None) -> tuple[dict, dict, bool]:
        with entry.lock:
            current = entry.data
            prev_dirty = entry.dirty
            current_rev = safe_non_neg_int(current.get("meta", {}).get("revision"))

            if "baseRevision" in patch and patch["baseRevision"] is not None:
                base_rev = patch["baseRevision"]
                if isinstance(base_rev, bool) or not isinstance(base_rev, int):
                    raise ValidationError("Invalid baseRevision")
                if base_rev != current_rev:
                    raise ConflictError(
                        "Profile revision mismatch",
                        payload={"revision": current_rev, "profile": copy.deepcopy(current)},
                    )

            updated = copy.deepcopy(current)

            # 1. Profile metadata patch
            if profile_patch is not None:
                if "avatar" in profile_patch:
                    if profile_patch["avatar"] not in VALID_AVATARS:
                        raise ValidationError("Invalid avatar")
                    updated["profile"]["avatar"] = profile_patch["avatar"]
                if "name" in profile_patch:
                    raw_name = profile_patch["name"]
                    updated["profile"]["name"] = (
                        clean_default_name(raw_name) if profile_id == DEFAULT_PLAYER else raw_name.strip()
                    )

            # 2. Rewards replacement
            if "rewards" in patch and patch["rewards"] is not None:
                if not isinstance(patch["rewards"], dict):
                    raise ValidationError("Invalid rewards payload")
                updated["rewards"] = normalize_rewards(patch["rewards"])

            # 3. Practice patch (delta record, clear, or replace)
            if "practice" in patch and patch["practice"] is not None:
                practice_patch = patch["practice"]
                if not isinstance(practice_patch, dict):
                    raise ValidationError("Invalid practice patch")
                op = practice_patch.get("op")
                cur_practice = updated.get("practice", default_practice())
                if cur_practice.get("version") != PRACTICE_VERSION:
                    raise ConflictError(
                        "Practice history belongs to a newer version",
                        payload={"practiceRevision": cur_practice.get("revision")},
                    )

                if op == "record":
                    base_prac_rev = practice_patch.get("basePracticeRevision")
                    if base_prac_rev is not None and base_prac_rev != cur_practice["revision"]:
                        raise ConflictError(
                            "Practice revision mismatch",
                            payload={"practiceRevision": cur_practice["revision"]},
                        )
                    facts_patch = practice_patch.get("facts")
                    if facts_patch is not None:
                        if not isinstance(facts_patch, dict):
                            raise ValidationError("Invalid practice facts patch")
                        for fact_key, fact_val in facts_patch.items():
                            if not isinstance(fact_key, str) or not isinstance(fact_val, dict):
                                raise ValidationError("Invalid practice fact entry")
                            cur_practice["facts"][fact_key] = copy.deepcopy(fact_val)
                    attempts_patch = practice_patch.get("appendAttempts")
                    if attempts_patch is not None:
                        if not isinstance(attempts_patch, list):
                            raise ValidationError("Invalid practice attempts patch")
                        for item in attempts_patch:
                            if not isinstance(item, dict):
                                raise ValidationError("Invalid attempt entry")
                            cur_practice["recentAttempts"].append(copy.deepcopy(item))
                        if len(cur_practice["recentAttempts"]) > RECENT_ATTEMPT_LIMIT:
                            del cur_practice["recentAttempts"][:-RECENT_ATTEMPT_LIMIT]
                    questions_patch = practice_patch.get("appendQuestions")
                    if questions_patch is not None:
                        if not isinstance(questions_patch, list) or not all(valid_recent_question(item) for item in questions_patch):
                            raise ValidationError("Invalid practice questions patch")
                        merge_recent_questions(cur_practice["recentQuestions"], questions_patch)
                    if attempts_patch or questions_patch:
                        recover_question_answers(cur_practice["recentQuestions"], cur_practice["recentAttempts"])
                elif op == "clear":
                    base_prac_rev = practice_patch.get("basePracticeRevision")
                    if base_prac_rev is not None and base_prac_rev != cur_practice["revision"]:
                        raise ConflictError(
                            "Practice revision mismatch",
                            payload={"practiceRevision": cur_practice["revision"]},
                        )
                    updated["practice"] = default_practice(cur_practice["revision"] + 1)
                elif op == "replace":
                    updated["practice"] = normalize_practice(practice_patch.get("data"))
                else:
                    raise ValidationError("Unsupported practice patch op")

            # 4. Extensions shallow merge
            if "extensions" in patch and patch["extensions"] is not None:
                if not isinstance(patch["extensions"], dict):
                    raise ValidationError("Invalid extensions patch")
                updated.setdefault("extensions", {}).update(copy.deepcopy(patch["extensions"]))

            now = utc_now_iso()
            updated["meta"]["revision"] = current_rev + 1
            updated["meta"]["updatedAt"] = now

            entry.data = updated
            entry.dirty = True
            return current, updated, prev_dirty

    def patch_profile(self, profile_id: str, patch: dict) -> dict:
        """Validate & merge a partial update; flush profile metadata edits synchronously to disk."""
        if not is_valid_profile_id(profile_id):
            raise ValidationError("Invalid profile id")
        if not isinstance(patch, dict):
            raise ValidationError("Patch payload must be a JSON object")

        self._scan_directory()
        profile_patch = patch.get("profile")
        if profile_patch is not None:
            if not isinstance(profile_patch, dict):
                raise ValidationError("Invalid profile patch")
            with self._dir_lock:
                entry = self._entries.get(profile_id)
                created_default = False
                if entry is None:
                    if profile_id != DEFAULT_PLAYER:
                        raise NotFoundError("Profile not found")
                    doc = default_profile_doc(DEFAULT_PLAYER)
                    path = self._safe_path("default.json")
                    entry = _Entry(profile_id=DEFAULT_PLAYER, path=path, data=doc, exists_on_disk=False)
                    self._entries[DEFAULT_PLAYER] = entry
                    created_default = True

                try:
                    if "name" in profile_patch:
                        raw_name = profile_patch["name"]
                        if not isinstance(raw_name, str):
                            raise ValidationError("Invalid player name")
                        if profile_id == DEFAULT_PLAYER:
                            new_name = clean_default_name(raw_name)
                            if new_name:
                                used_names = self._existing_names_lower(
                                    exclude_id=DEFAULT_PLAYER, include_default_labels=False
                                )
                                if new_name.lower() in used_names:
                                    raise ConflictError("That player name is already in use")
                        else:
                            new_name = raw_name.strip()
                            if not new_name:
                                raise ValidationError("Enter a player name")
                            used_names = self._existing_names_lower(
                                exclude_id=profile_id, include_default_labels=True
                            )
                            if new_name.lower() in used_names:
                                raise ConflictError("That player name is already in use")

                    current, updated, prev_dirty = self._apply_patch_locked(profile_id, entry, patch, profile_patch)
                except ProfileStoreError:
                    if created_default:
                        self._entries.pop(DEFAULT_PLAYER, None)
                    raise

                old_name = current.get("profile", {}).get("name", "")
                updated_name = updated.get("profile", {}).get("name", "")
                desired_path = (
                    self._rename_target_path(profile_id, updated_name, entry.path)
                    if "name" in profile_patch and updated_name != old_name
                    else entry.path
                )
                try:
                    self._flush_entry(entry, target_path=desired_path)
                except OSError as error:
                    with entry.lock:
                        entry.data = current
                        entry.dirty = prev_dirty
                    if created_default:
                        self._entries.pop(DEFAULT_PLAYER, None)
                    raise ProfileStoreError(f"Could not save profile: {error}", status=500) from error

                with entry.lock:
                    return {
                        "id": profile_id,
                        "revision": updated["meta"]["revision"],
                        "updatedAt": updated["meta"]["updatedAt"],
                        "practiceRevision": updated.get("practice", {}).get("revision", 0),
                        "profile": copy.deepcopy(updated["profile"]),
                        "fileName": entry.path.name,
                    }

        with self._dir_lock:
            entry = self._entries.get(profile_id)
            if entry is None:
                if profile_id != DEFAULT_PLAYER:
                    raise NotFoundError("Profile not found")
                doc = default_profile_doc(DEFAULT_PLAYER)
                path = self._safe_path("default.json")
                entry = _Entry(profile_id=DEFAULT_PLAYER, path=path, data=doc, exists_on_disk=False)
                self._entries[DEFAULT_PLAYER] = entry

        _, updated, _ = self._apply_patch_locked(profile_id, entry, patch, None)
        self._dirty_event.set()

        with entry.lock:
            response = {
                "id": profile_id,
                "revision": updated["meta"]["revision"],
                "updatedAt": updated["meta"]["updatedAt"],
                "practiceRevision": updated.get("practice", {}).get("revision", 0),
            }
            if entry.last_write_error:
                response["diskSyncWarning"] = entry.last_write_error
            return response

    def delete_profile(self, profile_id: str) -> None:
        if profile_id == DEFAULT_PLAYER:
            raise ValidationError("Default profile cannot be deleted")
        if not is_valid_profile_id(profile_id):
            raise ValidationError("Invalid profile id")

        self._scan_directory()
        with self._dir_lock:
            entry = self._entries.pop(profile_id, None)
            if entry is None:
                raise NotFoundError("Profile not found")
            with entry.io_lock:
                with entry.lock:
                    entry.deleted = True
                    entry.dirty = False
                    target_path = entry.path
                try:
                    target_path.unlink(missing_ok=True)
                except OSError as error:
                    with entry.lock:
                        entry.deleted = False
                    self._entries[profile_id] = entry
                    raise ProfileStoreError(f"Could not delete profile: {error}", status=500) from error

    def export_profile_bytes(self, profile_id: str) -> tuple[bytes, str]:
        if not is_valid_profile_id(profile_id):
            raise ValidationError("Invalid profile id")
        self._scan_directory()
        self.flush_profile(profile_id)
        doc, _, file_name = self.get_profile(profile_id)
        return format_profile_json(doc).encode("utf-8"), file_name
