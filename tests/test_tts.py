"""Unit tests for TTS text preparation and model configuration in serve.py."""

from __future__ import annotations

from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import serve  # noqa: E402


class TtsTests(unittest.TestCase):
    def test_prepare_tts_text_prevents_leading_one_sandhi_in_mandarin_math(self):
        self.assertEqual(serve.prepare_tts_text("zh", "一加一，等于几。"), "一;加一，等于几。")
        self.assertEqual(serve.prepare_tts_text("zh", "一加九，等于几。"), "一;加九，等于几。")
        self.assertEqual(serve.prepare_tts_text("zh", "一减零，等于几。"), "一;减零，等于几。")
        self.assertEqual(serve.prepare_tts_text("zh", "一乘以五，等于几。"), "一;乘以五，等于几。")
        self.assertEqual(serve.prepare_tts_text("zh", "一除以一，等于几。"), "一;除以一，等于几。")

    def test_prepare_tts_text_preserves_other_mandarin_and_english_prompts(self):
        self.assertEqual(serve.prepare_tts_text("zh", "九加一，等于几。"), "九加一，等于几。")
        self.assertEqual(serve.prepare_tts_text("zh", "十一减一，等于几。"), "十一减一，等于几。")
        self.assertEqual(serve.prepare_tts_text("zh", "三加五，等于几。"), "三加五，等于几。")
        self.assertEqual(serve.prepare_tts_text("en", "What is one plus nine?"), "What is one plus nine?")

    def test_mandarin_tts_model_uses_tuned_matcha_zh_en(self):
        model = serve.TTS_MODELS["zh"]
        self.assertEqual(model.kind, "matcha")
        self.assertEqual(model.name, "matcha-icefall-zh-en")
        self.assertAlmostEqual(model.speed, 0.96)
        self.assertAlmostEqual(model.noise_scale, 0.667)
        self.assertEqual([item.filename for item in model.extra], ["vocos-16khz-univ.onnx"])


if __name__ == "__main__":
    unittest.main()
