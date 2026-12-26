import test from "node:test";
import assert from "node:assert/strict";
import {PracticeStore, RECENT_ATTEMPT_LIMIT, RECENT_QUESTION_LIMIT, PRACTICE_VERSION, practiceReview} from "../resources/practice.js";

function answer(store, question, {number = 12, correct = true, activeMs = 6500, input = "keyboard", confirmed = false, at = 1} = {}) {
  store.answer(question, {number, correct, input, sample: question.sample(input, activeMs), confirmed, at});
}

test("recent questions rotate independently per language while lifetime counts stay accurate", () => {
  const deltas = [];
  const store = new PracticeStore({onChange: (playerId, delta) => deltas.push({playerId, delta})});
  const chineseQuestion = store.begin("default", "+:6:6", {language: "zh", pace: "normal", roundId: "zh", question: 1}, 0);
  answer(store, chineseQuestion, {number: 10, correct: false, at: 0});
  answer(store, chineseQuestion, {number: 11, correct: false, at: 0});
  answer(store, chineseQuestion, {at: 0});
  const total = RECENT_QUESTION_LIMIT + 7;
  for (let index = 0; index < total; index++) {
    const question = store.begin("default", "+:7:5", {language: "en", pace: "normal", roundId: "en", question: index + 1}, 0);
    answer(store, question, {at: index + 1});
  }
  const snapshot = store.getRaw("default");
  const reloaded = new PracticeStore();
  reloaded.setData("default", snapshot);
  const data = reloaded.load("default");

  assert.equal(data.recentAttempts.length, RECENT_ATTEMPT_LIMIT);
  assert.equal(data.recentAttempts[0].question, 8);
  assert.equal(data.recentAttempts.at(-1).question, total);
  assert.equal(data.facts["+:7:5"].firstTryCorrect, total);
  assert.equal(data.recentQuestions.en.length, RECENT_QUESTION_LIMIT);
  assert.equal(data.recentQuestions.en[0].question, 8);
  assert.equal(data.recentQuestions.zh.length, 1);
  const english = practiceReview(data, "en");
  assert.equal(english.answerCount, RECENT_QUESTION_LIMIT);
  assert.equal(english.wrongAnswerCount, 0);
  assert.equal(english.rows[0].timed, RECENT_QUESTION_LIMIT);
  assert.equal(english.rows[0].medianMs, 6500);
  const chinese = practiceReview(data, "zh");
  assert.equal(chinese.rows[0].key, "+:6:6");
  assert.equal(chinese.answerCount, 3);
  assert.equal(chinese.wrongAnswerCount, 2);
  assert.equal(chinese.rows[0].wrongRate, 2 / 3);
  assert.equal(deltas.length, total + 3);
  assert.equal(deltas.at(-1).delta.op, "record");
  assert.equal(deltas.at(-1).delta.appendAttempts.length, 1);
  assert.equal(deltas.at(-1).delta.appendQuestions.length, 1);
});

test("wrong answers count every attempt and unanswered reveals and timeouts have their own outcomes", () => {
  const store = new PracticeStore();
  const begin = () => store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0);
  const corrected = begin();
  answer(store, corrected, {number: 11, correct: false});
  answer(store, corrected, {number: 10, correct: false});
  corrected.hint = "afterWrong";
  answer(store, corrected);
  store.finish(corrected, "ended");

  const afterWrong = begin();
  answer(store, afterWrong, {number: 11, correct: false, input: "voice"});
  afterWrong.hint = "afterWrong";
  store.finish(afterWrong, "revealed", 2);
  store.finish(begin(), "revealed", 3);
  store.finish(begin(), "timedOut", 4);
  store.finish(begin(), "ended", 5);

  const state = store.load("default");
  const fact = state.facts["+:7:5"];
  assert.equal(fact.seen, 5);
  assert.equal(fact.results, 3);
  assert.equal(fact.missed, 3);
  assert.equal(fact.wrongAttempts, 3);
  assert.equal(fact.corrected, 1);
  assert.equal(fact.assisted, 1);
  assert.equal(fact.revealed, 2);
  assert.equal(fact.timedOut, 1);
  assert.equal(fact.ended, 1);
  assert.deepEqual(state.recentAttempts.map(attempt => attempt.try), [1, 2, 3, 1]);
  const review = practiceReview(state, "en");
  assert.equal(review.count, 4);
  assert.equal(review.answerCount, 4);
  assert.equal(review.wrongAnswerCount, 3);
  assert.equal(review.rows[0].wrongAnswerCount, 3);
  assert.equal(review.rows[0].answerCount, 4);
  assert.equal(review.rows[0].wrongRate, .75);
  assert.equal(review.rows[0].helped, 4);
  assert.equal(review.rows[0].helpResults, 4);
});

test("clock excludes prompt and overlapping pauses and snapshots the hint state at voice onset", () => {
  const store = new PracticeStore();
  const question = store.begin("default", "+:7:5", {language: "en", pace: "fast"}, 0);
  question.pause("prompt", true, 0);
  assert.deepEqual(question.sample("keyboard", 2000), {activeMs: 0, duringPrompt: true, hint: null, replays: 0});
  question.clocks.voice.pause("microphone", true, 0);
  question.pause("prompt", false, 3000);
  question.clocks.voice.pause("microphone", false, 4000);
  question.pause("dialog", true, 4500);
  question.pause("hidden", true, 5000);
  question.pause("dialog", false, 6000);
  question.pause("hidden", false, 10000);
  const sample = question.sample("voice", 13500);
  assert.equal(sample.activeMs, 4000);
  assert.equal(question.sample("keyboard", 13500).activeMs, 5000);
  question.hint = "automatic";
  store.answer(question, {number: 12, correct: true, input: "voice", sample});

  answer(store, store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0), {activeMs: 5999});
  const early = store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0);
  early.pause("prompt", true, 0);
  answer(store, early);
  const data = store.load("default");
  assert.deepEqual(practiceReview(data, "en", "keyboard").rows, []);
  assert.equal(practiceReview(data, "en", "voice").rows[0].medianMs, 4000);
  assert.equal(data.recentQuestions.en.find(record => record.id === early.id).responseMs, 0);
  assert.equal(data.facts["+:7:5"].timing.voice.fast.unassisted, 1);
  assert.equal(data.facts["+:7:5"].timing.keyboard.normal.count, 1);
});

test("practice review groups recent rates by equation and filters every metric by input", () => {
  const store = new PracticeStore();
  const begin = key => store.begin("default", key, {language: "en", pace: "normal"}, 0);
  const miss = key => {
    const question = begin(key);
    answer(store, question, {number: 11, correct: false});
    store.finish(question, "ended", 2);
  };
  miss("+:7:5");
  answer(store, begin("+:7:5"), {input: "voice", activeMs: 7000});
  miss("+:6:6");
  miss("+:6:6");
  answer(store, begin("+:5:7"), {input: "keyboard", activeMs: 6500});
  answer(store, begin("+:8:4"), {activeMs: 1000});

  const saved = store.load("default");
  const review = practiceReview(saved, "en");
  const {rows} = review;
  assert.equal(review.answerCount, 6);
  assert.equal(review.wrongAnswerCount, 3);
  assert.deepEqual(rows.map(({key, wrongAnswerCount, wrongRate}) => [key, wrongAnswerCount, wrongRate]), [
    ["+:6:6", 2, 1], ["+:7:5", 1, .5], ["+:5:7", 0, 0],
  ]);
  assert.equal(rows[1].answerCount, 2);
  assert.equal(rows[1].medianMs, 6750);
  const keyboard = practiceReview(saved, "en", "keyboard").rows;
  assert.equal(keyboard[1].wrongAnswerCount, 1);
  assert.equal(keyboard[1].answerCount, 1);
  assert.equal(keyboard[1].medianMs, 6500);
  assert.deepEqual(practiceReview(saved, "en", "voice").rows.map(row => row.key), ["+:7:5"]);
  assert.equal(practiceReview(saved, "en", "all", "time").rows[0].key, "+:7:5");
  assert.equal(practiceReview(saved, "zh").count, 0);
});

test("recognized wrong numbers and repeated mistakes each count as a wrong answer", () => {
  const store = new PracticeStore();
  const begin = () => store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0);
  const retried = begin();
  answer(store, retried, {number: 11, correct: false, input: "voice", activeMs: 1500});
  assert.equal(retried.firstCorrect, false);
  answer(store, retried, {input: "voice"});

  const repeated = begin();
  answer(store, repeated, {number: 10, correct: false, input: "voice", activeMs: 1200});
  repeated.noteVoiceRetry();
  answer(store, repeated, {number: 10, correct: false, input: "voice", confirmed: true, activeMs: 3400});
  repeated.hint = "afterWrong";
  answer(store, repeated, {input: "voice"});

  const fallback = begin();
  fallback.noteVoiceRetry();
  fallback.noteVoiceRetry();
  answer(store, fallback);
  answer(store, begin(), {input: "voice", activeMs: 2000});
  answer(store, begin(), {activeMs: 2000});

  const data = store.load("default");
  const voice = practiceReview(data, "en", "voice");
  assert.equal(voice.count, 4);
  assert.equal(voice.answerCount, 7);
  assert.equal(voice.wrongAnswerCount, 3);
  assert.equal(voice.voiceQuestions, 4);
  assert.equal(voice.voiceFallbacks, 1);
  assert.equal(voice.rows[0].wrongAnswerCount, 3);
  assert.equal(voice.rows[0].answerCount, 7);
  assert.equal(voice.rows[0].wrongRate, 3 / 7);
  assert.equal(voice.rows[0].helpRate, .25);
  assert.equal(voice.rows[0].medianMs, 1500);
  assert.deepEqual(data.recentAttempts.filter(attempt => !attempt.correct).map(({number, confirmed}) => [number, confirmed]),
    [[11, false], [10, false], [10, true]]);
  assert.equal(practiceReview(data, "en", "keyboard").count, 1);
  assert.equal(data.recentQuestions.en.find(record => record.id === fallback.id).responseMs, null);
});

test("older summaries recover all recorded answers from the attempt index without counting retries twice", () => {
  const question = {id: "round:1", factKey: "+:7:5", language: "en", input: "voice", firstCorrect: false,
    helped: true, outcome: "answered", at: 4};
  const attempt = {roundId: "round", question: 1, factKey: question.factKey, language: "en", input: "voice"};
  const last = {...attempt, try: 3, correct: true};
  const data = {recentQuestions: {en: [question], zh: []}, recentAttempts: [
    {...attempt, try: 2, correct: false}, last, last,
  ]};
  const review = practiceReview(data, "en");
  assert.equal(review.answerCount, 3);
  assert.equal(review.wrongAnswerCount, 2);
  assert.equal(review.incompleteQuestions, 0);
  assert.equal(review.rows[0].wrongRate, 2 / 3);

  // The summary still proves a wrong answer followed by a correct answer after the log rotates.
  const partial = practiceReview({...data, recentAttempts: []}, "en");
  assert.equal(partial.answerCount, 2);
  assert.equal(partial.wrongAnswerCount, 1);
  assert.equal(partial.incompleteQuestions, 1);
});

test("clearing one player bumps revision and rejects stale questions from before the reset", () => {
  const store = new PracticeStore();
  const stale = store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0);
  answer(store, store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0));
  answer(store, store.begin("other", "+:7:5", {language: "zh", pace: "normal"}, 0));

  const cleared = store.clear("default");
  assert.deepEqual(cleared, {previousRevision: 0, revision: 1});
  answer(store, stale);
  assert.deepEqual(store.load("default").recentAttempts, []);
  assert.deepEqual(store.load("default").facts, {});
  assert.deepEqual(store.load("default").recentQuestions, {en: [], zh: []});
  assert.equal(store.load("other").facts["+:7:5"].firstTryCorrect, 1);
  assert.equal(store.load("other").recentQuestions.zh.length, 1);
  answer(store, store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0));
  assert.equal(store.load("default").recentAttempts.length, 1);
});

test("an older app leaves a future practice record intact", () => {
  const store = new PracticeStore();
  const future = {version: PRACTICE_VERSION + 1, revision: 1, newData: 123};
  store.setData("default", future);
  answer(store, store.begin("default", "+:7:5", {pace: "normal"}, 0));
  assert.equal(store.clear("default"), null);
  assert.deepEqual(store.getRaw("default"), future);
});

test("PracticeStore.answer ignores non-integer values", () => {
  const store = new PracticeStore();
  const question = store.begin("default", "+:7:5", {language: "en", pace: "normal"}, 0);
  for (const invalid of [null, undefined, Number.NaN, "hello", 12.5]) {
    store.answer(question, {
      number: invalid,
      correct: false,
      input: "voice",
      sample: question.sample("voice", 1000),
      confirmed: false,
      at: 1000,
    });
  }
  const data = store.load("default");
  assert.deepEqual(data.facts, {});
  assert.deepEqual(data.recentAttempts, []);
  assert.deepEqual(data.recentQuestions, {en: [], zh: []});
  assert.equal(question.attempts, 0);
  assert.equal(question.wrongAttempts, 0);
});
