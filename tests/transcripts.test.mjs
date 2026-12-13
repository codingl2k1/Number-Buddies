import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  createSpeechParser,
  normalizeSpeech,
  validateTranscriptConfig,
} from "../resources/audio/transcripts.js";

const config = JSON.parse(
  readFileSync(new URL("../resources/audio/transcripts.json", import.meta.url), "utf8"),
);
const speech = createSpeechParser(config);

test("transcripts.json passes schema and collision validation", () => {
  assert.deepEqual(validateTranscriptConfig(config), []);
});

test("validateTranscriptConfig catches conflicts and schema errors", () => {
  const issues = validateTranscriptConfig({
    zh: {
      joinWords: true,
      numbers: {
        bad: {canonical: ["坏"]},
        2: {canonical: ["二"], aliases: ["耳"], ambiguous: ["耳"]},
        3: {canonical: [], aliases: ["耳"]},
      },
      commands: {
        pause: ["暂停"],
        resume: ["暂停"],
      },
    },
  });
  assert.ok(issues.some(msg => msg.includes('number key "bad"')));
  assert.ok(issues.some(msg => msg.includes("must define at least one canonical form")));
  assert.ok(issues.some(msg => msg.includes('phrase "耳" is mapped to both 2 and 3')));
  assert.ok(issues.some(msg => msg.includes('appears in both direct')));
  assert.ok(issues.some(msg => msg.includes('command phrase "暂停"')));
});

test("normalizeSpeech handles NFKC, curly apostrophes, and trailing punctuation", () => {
  assert.equal(normalizeSpeech("  It’s Five!! "), "it's five");
  assert.equal(normalizeSpeech("  啊。 "), "啊");
  assert.equal(normalizeSpeech(null), "");
});

test("Mandarin direct, filler/prefix, and repetition matching", () => {
  assert.equal(speech.parseAnswer("二", "zh"), 2);
  assert.equal(speech.parseAnswer("两", "zh"), 2);
  assert.equal(speech.parseAnswer("耳", "zh"), 2);
  assert.equal(speech.parseAnswer("啊五", "zh", {expected: 2}), 5);
  assert.equal(speech.parseAnswer("嗯答案是七。", "zh"), 7);
  assert.equal(speech.parseAnswer("五五", "zh"), 5);
  assert.equal(speech.parseAnswer("两两两", "zh"), 2);
  assert.equal(speech.parseAnswer("五五五五", "zh"), null);
  assert.equal(speech.parseAnswer("爸爸", "zh", {expected: 8}), null);
  assert.equal(speech.parseAnswer("2", "zh"), null);
});

test("Mandarin ambiguous homophones match only when expected", () => {
  assert.equal(speech.parseAnswer("啊", "zh", {expected: 2}), 2);
  assert.equal(speech.parseAnswer("啊。", "zh", {expected: 2}), 2);
  assert.equal(speech.parseAnswer("阿", "zh", {expected: 2}), 2);
  assert.equal(speech.parseAnswer("答案是啊", "zh", {expected: 2}), 2);
  assert.equal(speech.parseAnswer("嗯答案是啊", "zh", {expected: 2}), 2);
  assert.equal(speech.parseAnswer("啊", "zh", {expected: 8}), null);
  assert.equal(speech.parseAnswer("啊", "zh"), null);

  assert.equal(speech.parseAnswer("爸", "zh", {expected: 8}), 8);
  assert.equal(speech.parseAnswer("嗯爸", "zh", {expected: 8}), 8);
  assert.equal(speech.parseAnswer("爸", "zh", {expected: 10}), null);
  assert.equal(speech.parseAnswer("吧", "zh", {expected: 8}), 8);
  assert.equal(speech.parseAnswer("吧", "zh", {expected: 3}), null);
  assert.equal(speech.parseAnswer("妈", "zh", {expected: 8}), 8);
  assert.equal(speech.parseAnswer("妈", "zh", {expected: 3}), null);
  assert.equal(speech.parseAnswer("我", "zh", {expected: 5}), 5);
  assert.equal(speech.parseAnswer("我", "zh", {expected: 1}), null);
  assert.equal(speech.parseAnswer("五，五。", "zh"), 5);
  assert.equal(speech.parseAnswer("嗯，答案是七。", "zh"), 7);
});

test("English direct, digits, filler/prefix, and repetition matching", () => {
  assert.equal(speech.parseAnswer("seven", "en"), 7);
  assert.equal(speech.parseAnswer("The nine.", "en"), 9);
  assert.equal(speech.parseAnswer("ummm, it’s 12!", "en"), 12);
  assert.equal(speech.parseAnswer("the answer is   thir   teen", "en"), 13);
  assert.equal(speech.parseAnswer("19", "en"), null);
  assert.equal(speech.parseAnswer("five five", "en"), 5);
  assert.equal(speech.parseAnswer("Two, two.", "en"), 2);
  assert.equal(speech.parseAnswer("five five five", "en"), 5);
  assert.equal(speech.parseAnswer("five five five five", "en"), null);
  assert.equal(speech.parseAnswer("tree tree", "en"), null);
});

test("English ambiguous conversational homophones match only when expected", () => {
  assert.equal(speech.parseAnswer("Oh,", "en", {expected: 0}), 0);
  assert.equal(speech.parseAnswer("Oh,", "en", {expected: 2}), null);
  assert.equal(speech.parseAnswer("No!", "en", {expected: 9}), 9);
  assert.equal(speech.parseAnswer("No!", "en", {expected: 4}), null);
  assert.equal(speech.parseAnswer("Nice!", "en", {expected: 9}), 9);
  assert.equal(speech.parseAnswer("Nice!", "en", {expected: 4}), null);
  assert.equal(speech.parseAnswer("There are", "en", {expected: 0}), null);
  assert.equal(speech.parseAnswer("Well,", "en", {expected: 1}), null);
  assert.equal(speech.parseAnswer("Turn!", "en", {expected: 10}), null);
});

test("voice commands and numberWord work across languages", () => {
  assert.equal(speech.parseCommand("暂停 游戏！", "zh"), "pause");
  assert.equal(speech.parseCommand("Give   me a hint.", "en"), "hint");
  assert.equal(speech.parseCommand("unknown", "en"), undefined);
  assert.equal(speech.numberWord(2, "zh"), "二");
  assert.equal(speech.numberWord(14, "en"), "fourteen");
  assert.equal(speech.numberWord(99, "zh"), "99");
});

test("config-only extensibility: new language and shared ambiguous phrase", () => {
  const extended = createSpeechParser({
    es: {
      joinWords: false,
      digits: true,
      fillers: ["eh"],
      prefixes: ["es"],
      numbers: {
        2: {canonical: ["dos"], ambiguous: ["ah"]},
        4: {canonical: ["cuatro"], ambiguous: ["ah"]},
      },
      commands: {
        pause: ["pausa"],
      },
    },
  });
  assert.deepEqual(validateTranscriptConfig({
    es: {
      joinWords: false,
      numbers: {
        2: {canonical: ["dos"], ambiguous: ["ah"]},
        4: {canonical: ["cuatro"], ambiguous: ["ah"]},
      },
    },
  }), []);
  assert.equal(extended.parseAnswer("ehhh es dos", "es"), 2);
  assert.equal(extended.parseAnswer("ah", "es", {expected: 2}), 2);
  assert.equal(extended.parseAnswer("ah", "es", {expected: 4}), 4);
  assert.equal(extended.parseAnswer("ah", "es", {expected: 5}), null);
  assert.equal(extended.parseCommand("pausa", "es"), "pause");
});

test("fallback parser works when config is unavailable", () => {
  const fallback = createSpeechParser(null);
  assert.equal(fallback.parseAnswer("五", "zh"), 5);
  assert.equal(fallback.parseAnswer("twelve", "en"), 12);
  assert.equal(fallback.numberWord(8, "zh"), "八");
});
