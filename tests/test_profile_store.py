"""Unit and HTTP integration tests for ProfileStore and serve.py /api/profiles."""

from __future__ import annotations

from contextlib import redirect_stderr
import io
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from profile_store import (  # noqa: E402
    ConflictError,
    DEFAULT_PLAYER,
    PLAYER_LIMIT,
    PRACTICE_VERSION,
    ProfileStore,
    RECENT_ATTEMPT_LIMIT,
    RECENT_QUESTION_LIMIT,
    REWARDS_VERSION,
    ValidationError,
    default_profile_doc,
    format_profile_json,
    profile_filename,
)


class ProfileStoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.profiles_dir = Path(self.tmp.name) / "profiles"
        self.store = ProfileStore(self.profiles_dir)

    def tearDown(self):
        self.store.close()
        self.tmp.cleanup()

    def test_scene_progress_is_persisted_without_counting_stars_twice(self):
        doc, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertEqual(doc["rewards"]["sceneTracks"], {})
        self.store.patch_profile(
            DEFAULT_PLAYER,
            {
                "rewards": {
                    "version": 5,
                    "tracks": {
                        "zh": {"stars": 18},
                        "en": {"stars": 6},
                        "quanzhou": {"stars": 12, "stats": {
                            "totalSolved": 6, "zeroOperandSolved": 2, "overTenAddSolved": 1,
                            "teenSubSolved": 3, "crossTenSubSolved": 2,
                        }},
                    },
                    "sceneTracks": {
                        "meadow": {"stars": 8, "stats": {"totalSolved": 4, "zeroOperandSolved": 3}},
                        "lagoon": {"stars": 4, "stats": {"totalSolved": 2, "overTenAddSolved": 2}},
                    },
                    "stickers": {
                        "unlocked": ["quanzhou-kaiyuan", "quanzhou-flower-wreath", "quanzhou-tusun-jelly"],
                        "placed": ["quanzhou-kaiyuan"],
                        "quanzhouClaimAnswers": 3,
                        "goalStarts": {"quanzhou-four-fruit-soup": 10},
                    },
                },
            },
        )
        self.store.close()
        self.store = ProfileStore(self.profiles_dir)
        reloaded, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertNotIn("quanzhou", reloaded["rewards"]["tracks"])
        scene_tracks = reloaded["rewards"]["sceneTracks"]
        self.assertEqual(scene_tracks["quanzhou"]["stars"], 12)
        self.assertEqual(scene_tracks["quanzhou"]["stats"]["totalSolved"], 6)
        self.assertEqual(scene_tracks["quanzhou"]["stats"]["zeroOperandSolved"], 2)
        self.assertEqual(scene_tracks["quanzhou"]["stats"]["overTenAddSolved"], 1)
        self.assertEqual(scene_tracks["quanzhou"]["stats"]["teenSubSolved"], 3)
        self.assertEqual(scene_tracks["quanzhou"]["stats"]["crossTenSubSolved"], 2)
        self.assertEqual(scene_tracks["meadow"]["stats"]["zeroOperandSolved"], 3)
        self.assertEqual(scene_tracks["lagoon"]["stats"]["overTenAddSolved"], 2)
        self.assertEqual(reloaded["rewards"]["stickers"]["placed"], ["quanzhou-kaiyuan"])
        self.assertNotIn("quanzhouClaimAnswers", reloaded["rewards"]["stickers"])
        self.assertEqual(reloaded["rewards"]["stickers"]["goalStarts"], {"quanzhou-four-fruit-soup": 10})
        self.assertEqual(self.store.list_profiles()[0]["summary"]["totalStars"], 24)

    def test_summary_excludes_legacy_quanzhou_track_from_unrecognized_rewards(self):
        doc = default_profile_doc(DEFAULT_PLAYER)
        doc["rewards"] = {
            "version": REWARDS_VERSION + 1,
            "tracks": {"en": {"stars": 10}, "quanzhou": {"stars": 6}},
        }
        stored, _ = self.store.upsert_profile(DEFAULT_PLAYER, doc)
        self.assertEqual(stored["rewards"], doc["rewards"])
        self.assertEqual(self.store.list_profiles()[0]["summary"]["totalStars"], 10)

    def test_compact_leaf_json_is_human_readable_and_roundtrips(self):
        doc = default_profile_doc("a" * 32, name="小美", avatar="fox")
        doc["rewards"]["stickers"]["unlocked"] = ["rainbow", "wand"]
        doc["practice"]["facts"]["+:7:5"] = {
            "seen": 1,
            "timing": {"keyboard": {"normal": {"count": 1, "totalMs": 3200, "slow": 0, "slowMs": 0, "unassisted": 1, "unassistedMs": 3200}}},
        }
        doc["practice"]["recentAttempts"] = [{"factKey": "+:7:5", "correct": True, "activeMs": 3200}]

        rendered = format_profile_json(doc)
        self.assertIn('"小美"', rendered)  # Unescaped UTF-8
        self.assertIn('["rainbow", "wand"]', rendered)  # Compact leaf array
        self.assertIn('{"factKey": "+:7:5", "correct": true, "activeMs": 3200}', rendered)
        self.assertEqual(json.loads(rendered), doc)

    def test_non_blocking_patch_commits_in_memory_and_background_writer_persists(self):
        res = self.store.patch_profile(
            DEFAULT_PLAYER,
            {
                "profile": {"name": "Alex", "avatar": "panda"},
                "rewards": {
                    "version": 5,
                    "tracks": {"zh": {"stars": 24, "stats": {"totalSolved": 8}}},
                    "stickers": {"unlocked": ["rainbow"], "placed": ["rainbow"]},
                },
                "practice": {
                    "op": "record",
                    "basePracticeRevision": 0,
                    "facts": {"+:3:4": {"seen": 1, "firstTryCorrect": 1}},
                    "appendAttempts": [{"factKey": "+:3:4", "correct": True}],
                },
            },
        )
        self.assertEqual(res["revision"], 1)

        # Immediately readable from memory even before waiting for disk.
        doc, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertEqual(doc["profile"]["name"], "Alex")
        self.assertEqual(doc["rewards"]["tracks"]["zh"]["stars"], 24)
        self.assertEqual(doc["practice"]["facts"]["+:3:4"]["seen"], 1)

        # Background writer persists atomically to default.json.
        self.store.flush_all()
        file_path = self.profiles_dir / "default.json"
        self.assertTrue(file_path.is_file())
        on_disk = json.loads(file_path.read_text(encoding="utf-8"))
        self.assertEqual(on_disk["profile"]["name"], "Alex")
        self.assertEqual(on_disk["rewards"]["stickers"]["placed"], ["rainbow"])

    def test_copied_profile_file_is_hot_discovered_without_restart(self):
        # Create a profile on "Machine A" and copy its file (even renamed!) to "Machine B".
        transferred_id = "c" * 32
        transferred_doc = default_profile_doc(transferred_id, name="Maya", avatar="cat")
        transferred_doc["meta"]["revision"] = 7
        transferred_doc["rewards"]["tracks"]["en"]["stars"] = 120
        transferred_doc["rewards"]["stickers"]["unlocked"] = ["en-eiffel"]

        copied_path = self.profiles_dir / "copied-from-other-mac.json"
        copied_path.write_text(format_profile_json(transferred_doc), encoding="utf-8")

        roster = self.store.list_profiles()
        ids = [item["id"] for item in roster]
        self.assertIn(DEFAULT_PLAYER, ids)
        self.assertIn(transferred_id, ids)

        loaded, exists, file_name = self.store.get_profile(transferred_id)
        self.assertTrue(exists)
        self.assertEqual(file_name, "copied-from-other-mac.json")
        self.assertEqual(loaded["profile"]["name"], "Maya")
        self.assertEqual(loaded["rewards"]["tracks"]["en"]["stars"], 120)

    def test_corrupt_json_and_duplicate_ids_are_handled_safely(self):
        (self.profiles_dir / "broken.json").write_text("{not valid json", encoding="utf-8")

        dup_id = "d" * 32
        older = default_profile_doc(dup_id, name="Kid", avatar="bear")
        older["meta"]["revision"] = 2
        newer = default_profile_doc(dup_id, name="Kid", avatar="frog")
        newer["meta"]["revision"] = 9

        (self.profiles_dir / "kid-old.json").write_text(format_profile_json(older), encoding="utf-8")
        (self.profiles_dir / "kid-new.json").write_text(format_profile_json(newer), encoding="utf-8")

        roster = self.store.list_profiles()
        named = [item for item in roster if item["id"] == dup_id]
        self.assertEqual(len(named), 1)
        self.assertEqual(named[0]["avatar"], "frog")
        self.assertEqual(named[0]["fileName"], "kid-new.json")

    def test_create_limit_delete_and_path_traversal_rejection(self):
        created_ids = []
        for idx in range(1, PLAYER_LIMIT):
            doc = self.store.create_profile(name=f"Kid {idx}", avatar="fox")
            created_ids.append(doc["id"])
            expected_name = profile_filename(doc["id"], f"Kid {idx}")
            self.assertTrue((self.profiles_dir / expected_name).is_file())

        with self.assertRaises(ConflictError):
            self.store.create_profile(name="One Too Many", avatar="cat")

        with self.assertRaises(ValidationError):
            self.store.delete_profile(DEFAULT_PLAYER)

        with self.assertRaises(ValidationError):
            self.store.get_profile("../etc/passwd")

        self.store.delete_profile(created_ids[0])
        roster = self.store.list_profiles()
        self.assertNotIn(created_ids[0], [item["id"] for item in roster])

    def test_practice_attempt_cap_clear_and_future_version_protection(self):
        attempts = [{"factKey": "+:1:1", "question": i} for i in range(RECENT_ATTEMPT_LIMIT + 15)]
        questions = [
            {"id": f"en:{i}", "language": "en", "factKey": "+:1:1", "at": i,
             "input": "keyboard", "firstCorrect": True, "helped": False, "responseMs": 4000,
             "voiceFallback": None, "outcome": "answered", "answerCount": 1, "wrongAnswerCount": 0}
            for i in range(RECENT_QUESTION_LIMIT + 15)
        ]
        questions.append({**questions[0], "id": "zh:1", "language": "zh"})
        self.store.patch_profile(
            DEFAULT_PLAYER,
            {"practice": {"op": "record", "basePracticeRevision": 0, "facts": {}, "appendAttempts": attempts,
                          "appendQuestions": questions}},
        )
        # A retry and out-of-order arrival cannot duplicate questions or evict the other language.
        self.store.patch_profile(DEFAULT_PLAYER, {"practice": {"op": "record", "basePracticeRevision": 0,
                                                               "appendQuestions": list(reversed(questions))}})
        doc, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertEqual(len(doc["practice"]["recentAttempts"]), RECENT_ATTEMPT_LIMIT)
        self.assertEqual(doc["practice"]["recentAttempts"][0]["question"], 15)
        history = doc["practice"]["recentQuestions"]
        self.assertEqual(len(history["en"]), RECENT_QUESTION_LIMIT)
        self.assertEqual(history["en"][0]["id"], "en:15")
        self.assertEqual(history["zh"], [questions[-1]])

        # Clear bumps practice revision; stale revision is rejected with 409.
        cleared = self.store.patch_profile(DEFAULT_PLAYER, {"practice": {"op": "clear", "basePracticeRevision": 0}})
        self.assertEqual(cleared["practiceRevision"], 1)
        doc, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertEqual(doc["practice"]["recentQuestions"], {"en": [], "zh": []})
        with self.assertRaises(ConflictError):
            self.store.patch_profile(
                DEFAULT_PLAYER,
                {"practice": {"op": "record", "basePracticeRevision": 0, "facts": {}, "appendAttempts": []}},
            )

        # Future practice version stays intact and rejects current-version mutations.
        future_id = "e" * 32
        future_doc = default_profile_doc(future_id, name="Future", avatar="panda")
        future_practice = {"version": PRACTICE_VERSION + 1, "revision": 1, "futureField": 999}
        future_doc["practice"] = future_practice
        self.store.upsert_profile(future_id, future_doc)
        with self.assertRaises(ConflictError):
            self.store.patch_profile(future_id, {"practice": {"op": "clear", "basePracticeRevision": 1}})
        reloaded, _, _ = self.store.get_profile(future_id)
        self.assertEqual(reloaded["practice"], future_practice)

    def test_migrate_language_tagged_attempts_and_preserve_legacy_practice(self):
        doc = default_profile_doc(DEFAULT_PLAYER, name="Alex", avatar="fox")
        doc["meta"]["revision"] = 12
        doc["rewards"]["tracks"]["en"]["stars"] = 42
        base = {"roundId": "round", "question": 1, "language": "en", "factKey": "+:7:5", "pace": "normal",
                "at": 1000, "try": 1, "input": "voice", "correct": False, "hint": None, "activeMs": 1200}
        legacy = {
            "version": 1,
            "revision": 4,
            "facts": {"+:7:5": {"seen": 15, "missed": 3, "revealed": 2}},
            "recentAttempts": [
                base,
                {**base, "try": 2, "at": 1100, "correct": True, "hint": "afterWrong"},
                {**base, "question": 2, "at": 1200, "language": "zh", "input": "keyboard", "correct": True},
                {**base, "question": 3, "at": 1300, "language": "en", "input": "keyboard"},
            ],
        }
        doc["practice"] = legacy
        file_path = self.profiles_dir / "default.json"
        file_path.write_text(format_profile_json(doc), encoding="utf-8")

        migrated, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        practice = migrated["practice"]
        self.assertEqual(practice["version"], PRACTICE_VERSION)
        self.assertEqual(practice["revision"], 5)
        self.assertEqual(migrated["meta"]["revision"], 13)
        self.assertEqual(practice["facts"], legacy["facts"])
        self.assertEqual(practice["recentAttempts"], legacy["recentAttempts"])
        self.assertEqual(migrated["profile"], doc["profile"])
        self.assertEqual(migrated["rewards"], doc["rewards"])
        english = practice["recentQuestions"]["en"]
        chinese = practice["recentQuestions"]["zh"]
        self.assertEqual(len(english), 2)
        self.assertFalse(english[0]["firstCorrect"])
        self.assertEqual(english[0]["answerCount"], 2)
        self.assertEqual(english[0]["wrongAnswerCount"], 1)
        self.assertEqual(english[0]["responseMs"], 1200)
        self.assertTrue(english[0]["helped"])
        self.assertIsNone(english[0]["voiceFallback"])
        self.assertFalse(english[1]["firstCorrect"])
        self.assertEqual(english[1]["answerCount"], 1)
        self.assertEqual(english[1]["wrongAnswerCount"], 1)
        self.assertIsNone(english[1]["helped"])
        self.assertEqual(len(chinese), 1)
        self.assertTrue(chinese[0]["firstCorrect"])
        self.assertEqual(chinese[0]["answerCount"], 1)
        self.assertEqual(chinese[0]["wrongAnswerCount"], 0)
        self.assertFalse(chinese[0]["helped"])
        self.assertEqual(chinese[0]["responseMs"], 1200)
        self.store.flush_all()
        self.assertEqual(json.loads(file_path.read_text(encoding="utf-8")), migrated)
        with self.assertRaises(ConflictError):
            self.store.patch_profile(DEFAULT_PLAYER, {"practice": {"op": "record", "basePracticeRevision": 4}})
        reopened = ProfileStore(self.profiles_dir)
        try:
            self.assertEqual(reopened.get_profile(DEFAULT_PLAYER)[0], migrated)
        finally:
            reopened.close()

    def test_restore_recorded_voice_misses_in_existing_question_history(self):
        doc = default_profile_doc(DEFAULT_PLAYER)
        practice = doc["practice"]
        doc["meta"]["revision"] = 12
        practice["revision"] = 4
        base = {"id": "round:1", "roundId": "round", "question": 1, "language": "en", "factKey": "+:7:5",
                "pace": "normal", "at": 1200, "input": "voice", "firstCorrect": None, "helped": True,
                "responseMs": None, "voiceFallback": False, "outcome": "answered"}
        english = [base, {**base, "id": "round:2", "question": 2, "at": 1400},
                   {**base, "id": "round:3", "question": 3, "at": 1500, "outcome": "timedOut"},
                   {**base, "id": "round:5", "question": 5, "at": 1550, "firstCorrect": False}]
        chinese = {**base, "language": "zh"}
        practice["recentQuestions"] = {"en": english, "zh": [chinese]}
        attempt = {"roundId": "round", "question": 1, "language": "en", "factKey": "+:7:5", "at": 1000,
                   "try": 1, "input": "voice", "number": 11, "correct": False, "confirmed": False}
        practice["recentAttempts"] = [
            attempt,
            {**attempt, "at": 1100, "try": 2, "number": 10},
            {**attempt, "at": 1100, "try": 2, "number": 10},
            {**attempt, "at": 1200, "try": 3, "number": 12, "correct": True},
            {**attempt, "question": 2, "at": 1400, "try": 2},
            {**attempt, "language": "zh", "number": 12, "correct": True},
        ]
        path = self.profiles_dir / "default.json"
        path.write_text(format_profile_json(doc), encoding="utf-8")

        recovered, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertEqual(recovered["meta"]["revision"], 13)
        self.assertEqual(recovered["practice"]["revision"], 4)
        self.assertEqual(recovered["practice"]["recentAttempts"], practice["recentAttempts"])
        self.assertEqual(recovered["practice"]["recentQuestions"], {
            "en": [{**base, "firstCorrect": False, "answerCount": 3, "wrongAnswerCount": 2},
                   {**english[1], "answerCount": 3, "wrongAnswerCount": 2, "answerCountsIncomplete": True},
                   {**english[2], "answerCount": 0, "wrongAnswerCount": 0, "answerCountsIncomplete": True},
                   {**english[3], "answerCount": 2, "wrongAnswerCount": 1, "answerCountsIncomplete": True}],
            "zh": [{**chinese, "firstCorrect": True, "answerCount": 1, "wrongAnswerCount": 0}],
        })
        self.store.flush_all()
        self.assertEqual(json.loads(path.read_text(encoding="utf-8")), recovered)

        # A still-open older client may append a numeric miss with an unknown first result.
        later = {**base, "id": "round:4", "question": 4, "at": 1600}
        self.store.patch_profile(DEFAULT_PLAYER, {"practice": {"op": "record", "basePracticeRevision": 4,
            "appendAttempts": [{**attempt, "question": 4, "at": 1600}], "appendQuestions": [later]}})
        saved, _, _ = self.store.get_profile(DEFAULT_PLAYER)
        self.assertFalse(saved["practice"]["recentQuestions"]["en"][-1]["firstCorrect"])
        self.assertEqual(saved["practice"]["recentQuestions"]["en"][-1]["wrongAnswerCount"], 1)

        # The recovered result survives later rotation of the attempt buffer.
        self.store.patch_profile(DEFAULT_PLAYER, {"practice": {"op": "record", "basePracticeRevision": 4,
            "appendAttempts": [{"factKey": "+:1:1", "question": i} for i in range(RECENT_ATTEMPT_LIMIT)]}})
        self.store.flush_all()
        reopened = ProfileStore(self.profiles_dir)
        try:
            saved = reopened.get_profile(DEFAULT_PLAYER)[0]["practice"]
            self.assertFalse(saved["recentQuestions"]["en"][0]["firstCorrect"])
            self.assertEqual(saved["recentQuestions"]["en"][0]["answerCount"], 3)
            self.assertEqual(saved["recentQuestions"]["en"][0]["wrongAnswerCount"], 2)
            self.assertIsNone(saved["recentQuestions"]["en"][1]["firstCorrect"])
            self.assertEqual(saved["recentQuestions"]["en"][1]["wrongAnswerCount"], 2)
        finally:
            reopened.close()

    def test_profile_edit_flushes_synchronously_and_renames_named_profile_file(self):
        # Default profile edit persists immediately without waiting for background flush.
        default_res = self.store.patch_profile(DEFAULT_PLAYER, {"profile": {"name": "Alex", "avatar": "cat"}})
        self.assertEqual(default_res["profile"]["name"], "Alex")
        self.assertEqual(default_res["profile"]["avatar"], "cat")
        self.assertEqual(default_res["fileName"], "default.json")
        default_disk = json.loads((self.profiles_dir / "default.json").read_text(encoding="utf-8"))
        self.assertEqual(default_disk["profile"]["name"], "Alex")
        self.assertEqual(default_disk["profile"]["avatar"], "cat")

        # Named profile edit (rename + avatar) persists immediately and renames file on disk.
        created = self.store.create_profile(name="爸爸", avatar="panda")
        pid = created["id"]
        old_file = self.profiles_dir / profile_filename(pid, "爸爸")
        self.assertTrue(old_file.is_file())

        renamed = self.store.patch_profile(pid, {"profile": {"name": "妈妈", "avatar": "bunny"}})
        new_name = profile_filename(pid, "妈妈")
        new_file = self.profiles_dir / new_name
        self.assertEqual(renamed["profile"]["name"], "妈妈")
        self.assertEqual(renamed["profile"]["avatar"], "bunny")
        self.assertEqual(renamed["fileName"], new_name)
        self.assertFalse(old_file.exists())
        self.assertTrue(new_file.is_file())
        on_disk = json.loads(new_file.read_text(encoding="utf-8"))
        self.assertEqual(on_disk["profile"]["name"], "妈妈")
        self.assertEqual(on_disk["profile"]["avatar"], "bunny")

        # Case-only rename updates filename safely even on case-insensitive filesystems.
        latin = self.store.create_profile(name="maya", avatar="fox")
        latin_id = latin["id"]
        case_res = self.store.patch_profile(latin_id, {"profile": {"name": "Maya", "avatar": "frog"}})
        expected_case_name = profile_filename(latin_id, "Maya")
        self.assertEqual(case_res["fileName"], expected_case_name)
        disk_names = [entry.name for entry in self.profiles_dir.iterdir()]
        self.assertIn(expected_case_name, disk_names)
        latin_disk = json.loads((self.profiles_dir / expected_case_name).read_text(encoding="utf-8"))
        self.assertEqual(latin_disk["profile"]["name"], "Maya")
        self.assertEqual(latin_disk["profile"]["avatar"], "frog")

        # Duplicate name conflict leaves existing profile and disk file untouched.
        with self.assertRaises(ConflictError):
            self.store.patch_profile(latin_id, {"profile": {"name": "Alex", "avatar": "bear"}})
        still_maya, _, still_file = self.store.get_profile(latin_id)
        self.assertEqual(still_maya["profile"]["name"], "Maya")
        self.assertEqual(still_maya["profile"]["avatar"], "frog")
        self.assertEqual(still_file, expected_case_name)

    def test_close_flushes_dirty_profiles_on_shutdown(self):
        self.store.patch_profile(DEFAULT_PLAYER, {"rewards": {"version": 5, "tracks": {"zh": {"stars": 9, "stats": {}}}, "stickers": {"unlocked": [], "placed": []}}})
        self.store.close()
        on_disk = json.loads((self.profiles_dir / "default.json").read_text(encoding="utf-8"))
        self.assertEqual(on_disk["rewards"]["tracks"]["zh"]["stars"], 9)


class HttpProfileApiTests(unittest.TestCase):
    """End-to-end HTTP tests when serve.py dependencies (websockets) are importable."""

    def setUp(self):
        try:
            import serve  # noqa: F401
        except ImportError:
            self.skipTest("serve.py optional runtime dependencies not installed in this Python interpreter")
        self.serve = serve
        self.tmp = tempfile.TemporaryDirectory()
        self.server = serve.Server(("127.0.0.1", 0), serve.Handler, profiles_dir=Path(self.tmp.name) / "profiles")
        self.port = self.server.server_port
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=3)
        self.tmp.cleanup()

    def request(self, path, *, method="GET", body=None, headers=None):
        req_headers = dict(headers or {})
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            req_headers["Content-Type"] = "application/json; charset=utf-8"
        req = Request(f"http://127.0.0.1:{self.port}{path}", data=data, headers=req_headers, method=method)
        try:
            with urlopen(req, timeout=5) as resp:
                raw = resp.read()
                return resp.status, dict(resp.headers), json.loads(raw) if raw else None
        except HTTPError as err:
            raw = err.read()
            return err.code, dict(err.headers), json.loads(raw) if raw else None

    def test_full_http_crud_etag_and_export(self):
        status, _, data = self.request("/api/profiles")
        self.assertEqual(status, 200)
        self.assertEqual(len(data["profiles"]), 1)
        self.assertEqual(data["profiles"][0]["existsOnDisk"], False)

        # Create named profile
        status, headers, created = self.request("/api/profiles", method="POST", body={"name": "Maya", "avatar": "fox"})
        self.assertEqual(status, 201)
        maya_id = created["id"]
        etag = headers["ETag"]

        # Conditional GET returns 304
        status, _, _ = self.request(f"/api/profiles/{maya_id}", headers={"If-None-Match": etag})
        self.assertEqual(status, 304)

        # PATCH updates profile name, avatar, revision, and renames file on disk immediately
        status, _, patched = self.request(
            f"/api/profiles/{maya_id}",
            method="PATCH",
            body={"profile": {"name": "Mila", "avatar": "cat"}},
        )
        self.assertEqual(status, 200)
        self.assertEqual(patched["revision"], 2)
        self.assertEqual(patched["profile"]["name"], "Mila")
        self.assertEqual(patched["profile"]["avatar"], "cat")
        self.assertEqual(patched["fileName"], profile_filename(maya_id, "Mila"))
        self.assertTrue((self.server.profiles.profiles_dir / patched["fileName"]).is_file())
        self.assertFalse((self.server.profiles.profiles_dir / profile_filename(maya_id, "Maya")).exists())

        # PUT replaces full profile and bumps revision
        updated_doc = dict(created)
        updated_doc["profile"] = {"name": "Maya", "avatar": "panda", "isDefault": False}
        status, _, upserted = self.request(f"/api/profiles/{maya_id}", method="PUT", body=updated_doc)
        self.assertEqual(status, 200)
        self.assertEqual(upserted["meta"]["revision"], 3)
        self.assertEqual(upserted["profile"]["avatar"], "panda")
        self.assertTrue((self.server.profiles.profiles_dir / profile_filename(maya_id, "Maya")).is_file())

        # Export returns flushed JSON
        status, headers, exported = self.request(f"/api/profiles/{maya_id}/export")
        self.assertEqual(status, 200)
        self.assertIn("attachment;", headers["Content-Disposition"])
        self.assertEqual(exported["profile"]["avatar"], "panda")

        # Delete named profile
        status, _, _ = self.request(f"/api/profiles/{maya_id}", method="DELETE")
        self.assertEqual(status, 204)

        # Deleting again returns 404
        status, _, _ = self.request(f"/api/profiles/{maya_id}", method="DELETE")
        self.assertEqual(status, 404)

    def test_unified_log_format_across_http_asr_and_profile_store(self):
        from app_logging import configure_asr_failure_log, configure_logging

        # Repeated configure_logging() calls must remain idempotent (no duplicate handlers).
        app_logger = configure_logging("INFO")
        configure_logging("INFO")
        self.assertEqual(len(app_logger.handlers), 1)

        asr_log_path = Path(self.tmp.name) / "asr_failures.log"
        configure_asr_failure_log(asr_log_path, reset=True)
        buffer = io.StringIO()
        try:
            with redirect_stderr(buffer):
                status_ok, _, _ = self.request(
                    "/asr/log",
                    method="POST",
                    body={"language": "en", "context": "q=7+0=7", "reason": "unrecognized", "transcript": "Okay,"},
                )
                status_missing, _, _ = self.request("/does-not-exist")
                (self.server.profiles.profiles_dir / "broken.json").write_text("{bad", encoding="utf-8")
                self.server.profiles.list_profiles()
        finally:
            configure_asr_failure_log(None)

        self.assertEqual(status_ok, 204)
        self.assertEqual(status_missing, 404)
        lines = [line for line in buffer.getvalue().splitlines() if line.strip()]
        self.assertEqual(len(lines), 4)
        self.assertRegex(
            lines[0],
            r"^\[\d{2}:\d{2}:\d{2}\] \[WARNING\] \[ASR\] unrecognized en q=7\+0=7 transcript='Okay,'$",
        )
        self.assertRegex(
            lines[1],
            r"^\[\d{2}:\d{2}:\d{2}\] \[INFO\] \[HTTP\] 127\.0\.0\.1 POST /asr/log 204$",
        )
        self.assertRegex(
            lines[2],
            r"^\[\d{2}:\d{2}:\d{2}\] \[WARNING\] \[HTTP\] 127\.0\.0\.1 GET /does-not-exist 404$",
        )
        self.assertRegex(
            lines[3],
            r"^\[\d{2}:\d{2}:\d{2}\] \[WARNING\] \[ProfileStore\] Skipping invalid profile file broken\.json:",
        )
        logged_to_file = asr_log_path.read_text(encoding="utf-8").strip()
        self.assertEqual(logged_to_file, lines[0])


if __name__ == "__main__":
    unittest.main()
