import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createSpeechParser} from "../resources/audio/transcripts.js";
import {
  QuestionBroadcaster,
  formatQuestionSpeech,
  sampleBroadcastQuestion,
} from "../resources/audio/broadcast.js";

const config = JSON.parse(
  readFileSync(new URL("../resources/audio/transcripts.json", import.meta.url), "utf8"),
);
const speech = createSpeechParser(config);

test("formatQuestionSpeech produces natural English and Mandarin prompts for addition and subtraction", () => {
  assert.equal(
    formatQuestionSpeech({a: 3, b: 5, op: "+"}, "en", speech.numberWord),
    "What is three plus five?",
  );
  assert.equal(
    formatQuestionSpeech({a: 12, b: 4, op: "-"}, "en", speech.numberWord),
    "What is twelve minus four?",
  );
  assert.equal(
    formatQuestionSpeech({a: 0, b: 9, op: "+"}, "en", speech.numberWord),
    "What is zero plus nine?",
  );
  assert.equal(
    formatQuestionSpeech({a: 3, b: 5, op: "+"}, "zh", speech.numberWord),
    "三加五，等于几。",
  );
  assert.equal(
    formatQuestionSpeech({a: 2, b: 8, op: "+"}, "zh", speech.numberWord),
    "二加八，等于几。",
  );
  assert.equal(
    formatQuestionSpeech({a: 12, b: 4, op: "-"}, "zh", speech.numberWord),
    "十二减四，等于几。",
  );
  assert.equal(
    formatQuestionSpeech({a: 0, b: 0, op: "+"}, "zh", speech.numberWord),
    "零加零，等于几。",
  );
  assert.equal(
    formatQuestionSpeech({a: 9, b: 1, op: "+"}, "zh", speech.numberWord),
    "九加一，等于几。",
  );
});

test("formatQuestionSpeech falls back cleanly without a numberWord function", () => {
  assert.equal(formatQuestionSpeech({a: 7, b: 6, op: "+"}, "en"), "What is seven plus six?");
  assert.equal(formatQuestionSpeech({a: 18, b: 9, op: "-"}, "zh"), "十八减九，等于几。");
  assert.deepEqual(sampleBroadcastQuestion(), {a: 3, b: 5, op: "+"});
});

test("QuestionBroadcaster fetches, caches, and plays local TTS audio without ducking", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  let playCount = 0;
  let startedCount = 0;
  const fakeWav = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]).buffer;
  const fakeDecoded = {duration: 1.5};

  globalThis.fetch = async (url, {cache}) => {
    fetchCount++;
    assert.match(String(url), /^\/tts\/speak\?language=en&text=What\+is\+three\+plus\+five%3F$/);
    assert.equal(cache, "no-store");
    return {
      ok: true,
      async arrayBuffer() { return fakeWav; },
    };
  };

  const fakeAudio = {
    ducked: false,
    async playSpeechBuffer(wavBuffer, {decoded}) {
      playCount++;
      assert.equal(this.ducked, false);
      if (playCount === 1) {
        assert.equal(decoded, null);
        assert.equal(wavBuffer.byteLength, 8);
      } else {
        assert.equal(decoded, fakeDecoded);
      }
      return {played: true, audioBuffer: fakeDecoded};
    },
    stopSpeech() {},
  };

  try {
    const broadcaster = new QuestionBroadcaster();
    const prefetch = broadcaster.fetchAudio("What is three plus five?", "en");
    const first = await broadcaster.speak("What is three plus five?", "en", {
      audio: fakeAudio,
      allowFallback: false,
      prefetch,
      onStart: () => { startedCount++; },
    });
    assert.deepEqual(first, {played: true, engine: "local"});
    assert.equal(fetchCount, 1);
    assert.equal(startedCount, 1);

    // Second play should reuse the cached buffer without fetching again.
    const second = await broadcaster.speak("What is three plus five?", "en", {
      audio: fakeAudio,
      allowFallback: false,
      onStart: () => { startedCount++; },
    });
    assert.deepEqual(second, {played: true, engine: "local"});
    assert.equal(fetchCount, 1);
    assert.equal(playCount, 2);
    assert.equal(startedCount, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("QuestionBroadcaster does not retry a prefetched prompt when the local voice is unavailable", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount++;
    return {ok: false, status: 503};
  };

  try {
    const broadcaster = new QuestionBroadcaster();
    const text = "What is three plus five?";
    const prefetch = broadcaster.fetchAudio(text, "en");
    assert.deepEqual(await broadcaster.speak(text, "en", {prefetch, allowFallback: false}), {
      played: false, engine: "none",
    });
    assert.equal(fetchCount, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("QuestionBroadcaster checkStatus queries the requested language", async () => {
  const originalFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async url => {
    seen.push(String(url));
    return {
      ok: true,
      async json() { return {status: "ready"}; },
    };
  };
  try {
    const broadcaster = new QuestionBroadcaster();
    assert.equal(await broadcaster.checkStatus("zh"), "ready");
    assert.equal(await broadcaster.checkStatus("en"), "ready");
    assert.deepEqual(seen, ["/tts/status?language=zh", "/tts/status?language=en"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("QuestionBroadcaster respects abort signal cleanly", async () => {
  const broadcaster = new QuestionBroadcaster();
  const controller = new AbortController();
  controller.abort();
  const result = await broadcaster.speak("三加五，等于几。", "zh", {
    audio: {playSpeechBuffer() { throw new Error("should not play"); }},
    signal: controller.signal,
    allowFallback: false,
  });
  assert.deepEqual(result, {played: false, engine: "none"});
});
