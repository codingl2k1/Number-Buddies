import test from "node:test";
import assert from "node:assert/strict";
import {PracticeStore, RECENT_ATTEMPT_LIMIT, practiceKey, practiceRanks} from "../resources/practice.js";

function browserStorage() {
  const records = new Map();
  return {
    read: key => JSON.parse(records.get(key) ?? "null"),
    write: (key, value) => Boolean(records.set(key, JSON.stringify(value))),
  };
}

function answer(store, question, {number = 12, correct = true, activeMs = 6500, input = "keyboard", at = 1} = {}) {
  store.answer(question, {number, correct, input, sample: question.sample(input, activeMs), at});
}

test("recent attempts rotate while lifetime counts survive reloads", () => {
  const {read, write} = browserStorage();
  const store = new PracticeStore(read, write);
  const total = RECENT_ATTEMPT_LIMIT + 7;
  for (let index = 0; index < total; index++) {
    const question = store.begin("default", "+:7:5", {pace: "normal", question: index + 1}, 0);
    answer(store, question, {at: index + 1});
  }
  const reloaded = new PracticeStore(read, write).load("default");
  assert.equal(reloaded.recentAttempts.length, RECENT_ATTEMPT_LIMIT);
  assert.equal(reloaded.recentAttempts[0].question, 8);
  assert.equal(reloaded.recentAttempts.at(-1).question, total);
  assert.equal(reloaded.facts["+:7:5"].firstTryCorrect, total);
  assert.equal(practiceRanks(reloaded)[0].slow, total);
});

test("misses count once per appearance and timeout and exit have their own outcomes", () => {
  const {read, write} = browserStorage();
  const store = new PracticeStore(read, write);
  const begin = () => store.begin("default", "+:7:5", {pace: "normal"}, 0);
  const corrected = begin();
  answer(store, corrected, {number: 11, correct: false});
  answer(store, corrected, {number: 10, correct: false});
  corrected.hint = "afterWrong";
  answer(store, corrected);
  store.finish(corrected, "ended");

  const afterWrong = begin();
  answer(store, afterWrong, {number: 11, correct: false});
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
  assert.equal(practiceRanks(state)[0].missed, 3);
  assert.equal(practiceRanks(state)[0].slow, 0);
});

test("clock excludes prompt and overlapping pauses and snapshots the hint state at voice onset", () => {
  const {read, write} = browserStorage();
  const store = new PracticeStore(read, write);
  const question = store.begin("default", "+:7:5", {pace: "fast"}, 0);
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

  answer(store, store.begin("default", "+:7:5", {pace: "normal"}, 0), {activeMs: 5999});
  const early = store.begin("default", "+:7:5", {pace: "normal"}, 0);
  early.pause("prompt", true, 0);
  answer(store, early);
  const data = store.load("default");
  assert.deepEqual(practiceRanks(data, "keyboard"), []);
  assert.equal(practiceRanks(data, "voice")[0].averageMs, 4000);
  assert.equal(data.facts["+:7:5"].timing.voice.fast.unassisted, 1);
  assert.equal(data.facts["+:7:5"].timing.keyboard.normal.count, 1);
});

test("practice ranks combine misses and slow answers in one row per equation", () => {
  const {read, write} = browserStorage();
  const store = new PracticeStore(read, write);
  const begin = key => store.begin("default", key, {pace: "normal"}, 0);
  answer(store, begin("+:7:5"), {number: 11, correct: false});
  answer(store, begin("+:7:5"), {input: "voice", activeMs: 7000});
  answer(store, begin("+:6:6"), {number: 11, correct: false});
  answer(store, begin("+:6:6"), {number: 11, correct: false});
  answer(store, begin("+:5:7"), {input: "keyboard", activeMs: 6500});
  answer(store, begin("+:8:4"), {activeMs: 1000});

  const saved = store.load("default");
  const rows = practiceRanks(saved);
  assert.deepEqual(rows.map(({key, missed, slow}) => [key, missed, slow]), [
    ["+:6:6", 2, 0], ["+:7:5", 1, 1], ["+:5:7", 0, 1],
  ]);
  assert.equal(rows[1].results, 2);
  assert.equal(rows[1].averageMs, 7000);
  const keyboard = practiceRanks(saved, "keyboard");
  assert.equal(keyboard[1].missed, 1);
  assert.equal(keyboard[1].slow, 0);
  assert.equal(keyboard[1].averageMs, null);
  assert.deepEqual(practiceRanks(saved, "voice").map(row => row.key), ["+:6:6", "+:7:5"]);
});

test("clearing one player resets both stores and rejects results from before the reset", () => {
  const {read, write} = browserStorage();
  const store = new PracticeStore(read, write);
  const otherTab = new PracticeStore(read, write);
  const stale = otherTab.begin("default", "+:7:5", {pace: "normal"}, 0);
  answer(store, store.begin("default", "+:7:5", {pace: "normal"}, 0));
  answer(store, store.begin("other", "+:7:5", {pace: "normal"}, 0));
  write("number-buddies.player.default.rewards", {stars: 10});

  assert.equal(store.clear("default"), true);
  answer(otherTab, stale);
  assert.deepEqual(store.load("default").recentAttempts, []);
  assert.deepEqual(store.load("default").facts, {});
  assert.equal(store.load("other").facts["+:7:5"].firstTryCorrect, 1);
  assert.deepEqual(read("number-buddies.player.default.rewards"), {stars: 10});
  answer(otherTab, otherTab.begin("default", "+:7:5", {pace: "normal"}, 0));
  assert.equal(store.load("default").recentAttempts.length, 1);
});

test("an older app leaves a future practice record intact", () => {
  const {read, write} = browserStorage();
  const store = new PracticeStore(read, write);
  const future = {version: 2, revision: 1, newData: 123};
  write(practiceKey("default"), future);
  answer(store, store.begin("default", "+:7:5", {pace: "normal"}, 0));
  assert.equal(store.clear("default"), false);
  assert.deepEqual(read(practiceKey("default")), future);
});
