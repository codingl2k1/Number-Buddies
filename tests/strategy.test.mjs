import test from "node:test";
import assert from "node:assert/strict";
import {
  AdaptiveDeck,
  classifyFactRecord,
  computeFactMastery,
  diagnoseError,
  factsForPrereqFamily,
  generateCandidateStrategies,
  generatePatternCatalog,
  isValidFact,
  makeFact,
  prerequisiteFamilyFor,
  selectPatternString,
  selectStrategy,
  structuralDifficulty,
} from "../resources/strategy.js";

function makeSeededRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const deterministicRng = () => 0.5;

test("only Seedling includes zero operands, with at least six other questions between them", () => {
  for (const operation of ["add", "sub", "mixed"]) {
    for (const maximum of [10, 18]) {
      const deck = new AdaptiveDeck({
        maximum,
        operation,
        rng: makeSeededRng(415),
        practiceData: {facts: {"+:0:0": weakStats(), "-:0:0": weakStats()}},
      });
      for (const op of ["+", "-"]) {
        if (deck.facts[op]) assert.equal(deck.validKeys.has(`${op}:0:0`), maximum === 10);
      }
      let lastZero = 0;
      for (let number = 1; number <= 300; number++) {
        const fact = deck.next(number);
        if (fact.a === 0 || fact.b === 0) {
          assert.equal(maximum, 10);
          assert.ok(number - lastZero >= 7);
          lastZero = number;
        }
        deck.recordOutcome(fact, {wrongAnswers: number % 11 === 0 ? [1] : [], responseMs: 2200});
      }
      if (maximum === 10) assert.ok(lastZero > 0);
    }
  }
  assert.ok(isValidFact(makeFact("-", 7, 7), {maximum: 18, operation: "sub"}));
});

test("only a zero review that can be shown next blocks a practice sequence", () => {
  const zero = makeFact("+", 0, 3);
  const current = makeFact("+", 2, 3);
  for (const lastZeroAt of [4, 7]) {
    const deck = new AdaptiveDeck({maximum: 10, operation: "add", patternChance: 1, rng: () => 0.2});
    deck.questionNumber = 10;
    deck.lastZeroAt = lastZeroAt;
    deck.patternCooldown = 0;
    deck.spacedReviews.set(zero.key, {fact: zero, due: 11, stage: 1, reason: "retry"});
    deck.recordOutcome(current, {responseMs: 2000});

    if (lastZeroAt === 4) {
      assert.equal(deck.next(11).source, "spaced-review");
      continue;
    }
    for (let number = 11; number <= 13; number++) {
      const question = deck.next(number);
      assert.equal(question.source, "pattern");
      deck.recordOutcome(question, {responseMs: 2000});
    }
    assert.equal(deck.next(14).key, zero.key);
  }
});

function masteredStats(overrides = {}) {
  return {
    results: 6,
    cleanFirstTry: 6,
    cleanStreak: 5,
    missed: 0,
    lastMissAt: 0,
    lastCleanAt: 5000,
    timing: {keyboard: {normal: {unassisted: 6, unassistedMs: 12000}}},
    ...overrides,
  };
}

function weakStats(overrides = {}) {
  return {
    results: 4,
    cleanFirstTry: 0,
    cleanStreak: 0,
    missed: 4,
    lastMissAt: 9000,
    lastCleanAt: 1000,
    ...overrides,
  };
}

test("subtraction error diagnosis detects all 13 subtraction signatures", () => {
  assert.equal(diagnoseError(makeFact("-", 12, 5), 17).tag, "OP_CONFUSION");
  assert.equal(diagnoseError(makeFact("-", 7, 0), 0).tag, "ZERO_OR_SELF_SUB");
  assert.equal(diagnoseError(makeFact("-", 7, 7), 7).tag, "ZERO_OR_SELF_SUB");
  assert.equal(diagnoseError(makeFact("-", 13, 8), 15).tag, "SMALLER_FROM_LARGER");
  assert.equal(diagnoseError(makeFact("-", 15, 8), 13).tag, "SMALLER_FROM_LARGER");
  assert.equal(diagnoseError(makeFact("-", 17, 4), 3).tag, "DROPPED_TEN");
  assert.equal(diagnoseError(makeFact("-", 15, 8), 10).tag, "STOPPED_AT_TEN");
  assert.equal(diagnoseError(makeFact("-", 15, 8), 2).tag, "FORGOT_ONES_RECOMBINE");
  assert.equal(diagnoseError(makeFact("-", 15, 8), 3).tag, "ANSWERED_REMAINDER");
  assert.equal(diagnoseError(makeFact("-", 15, 8), 12).tag, "STUCK_IN_TEENS");
  assert.equal(diagnoseError(makeFact("-", 14, 8), 7).tag, "HALF_DOUBLE_SLIP");
  assert.equal(diagnoseError(makeFact("-", 15, 7), 7).tag, "HALF_DOUBLE_SLIP");
  assert.equal(diagnoseError(makeFact("-", 12, 3), 10).tag, "COUNT_BACK_FENCEPOST");
  assert.equal(diagnoseError(makeFact("-", 13, 5), 7).tag, "SUB_OFF_BY_1_LOW");
  assert.equal(diagnoseError(makeFact("-", 11, 4), 6).tag, "FORGOT_ONES_RECOMBINE");
  assert.equal(diagnoseError(makeFact("-", 9, 5), 9).tag, "OPERAND_INTRUSION");
  assert.equal(diagnoseError(makeFact("-", 9, 5), 1).tag, "ZONE_GENERAL_MISS");
  assert.equal(diagnoseError(makeFact("-", 15, 8), null, {revealed: true}).tag, "ZONE_GENERAL_MISS");
});

test("addition error diagnosis detects all addition signatures", () => {
  assert.equal(diagnoseError(makeFact("+", 7, 3), 4).tag, "OP_CONFUSION");
  assert.equal(diagnoseError(makeFact("+", 6, 0), 0).tag, "ZERO_IDENTITY");
  assert.equal(diagnoseError(makeFact("+", 0, 5), 0).tag, "ZERO_IDENTITY");
  assert.equal(diagnoseError(makeFact("+", 7, 8), 14).tag, "DOUBLE_SLIP");
  assert.equal(diagnoseError(makeFact("+", 7, 8), 16).tag, "DOUBLE_SLIP");
  assert.equal(diagnoseError(makeFact("+", 7, 8), 14).zone, "bridge10");
  assert.equal(diagnoseError(makeFact("+", 6, 4), 9).tag, "CLOSE_MISS");
  assert.equal(diagnoseError(makeFact("+", 4, 3), 4).tag, "OPERAND_INTRUSION");
  assert.equal(diagnoseError(makeFact("+", 7, 8), 12).tag, "DECADE_CROSS_FAIL");
  assert.equal(diagnoseError(makeFact("+", 4, 5), 2).tag, "WITHIN_10_GAP");
  assert.equal(diagnoseError(makeFact("+", 7, 8), null, {revealed: true}).tag, "DECADE_CROSS_FAIL");
});

test("7 + 8 motivating examples: near-double slip vs make-10 bridge and rotation", () => {
  const target = makeFact("+", 7, 8);

  // Near-double slip (7 + 8 -> 14) picks 7 + 7 -> 7 + 8 and populates solvedSteps on retry.
  const deck1 = new AdaptiveDeck({maximum: 18, operation: "add", language: "en", rng: deterministicRng});
  deck1.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [14]});
  const qBridge = deck1.next(2);
  assert.equal(qBridge.key, "+:7:7");
  assert.equal(qBridge.source, "scaffold");
  deck1.recordOutcome(qBridge, {outcome: "answered", firstTry: true, responseMs: 1800});
  const qRetry = deck1.next(3);
  assert.equal(qRetry.key, "+:7:8");
  assert.equal(qRetry.source, "scaffold-target");
  assert.deepEqual(
    qRetry.scaffoldMeta.solvedSteps.map(s => s.key),
    ["+:7:7"],
  );

  // Missing 7 + 8 with 12 when 7 + 7 is weak chooses MAKE_10_BRIDGE: 8 + 2 -> 10 + 5 -> 7 + 8.
  const practiceData = {facts: {"+:7:7": weakStats(), "+:8:8": weakStats()}};
  const deck2 = new AdaptiveDeck({maximum: 18, operation: "add", language: "zh", practiceData, rng: deterministicRng});
  deck2.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [12]});
  const b1 = deck2.next(2);
  assert.equal(b1.key, "+:8:2");
  assert.equal(b1.scaffoldMeta.diagnosisTag, "DECADE_CROSS_FAIL");
  deck2.recordOutcome(b1, {outcome: "answered", firstTry: true, responseMs: 1500});
  const b2 = deck2.next(3);
  assert.equal(b2.key, "+:10:5");
  deck2.recordOutcome(b2, {outcome: "answered", firstTry: true, responseMs: 1200});
  const retry2 = deck2.next(4);
  assert.equal(retry2.key, "+:7:8");
  assert.equal(retry2.source, "scaffold-target");
  assert.equal(retry2.scaffoldMeta.diagnosisTag, "DECADE_CROSS_FAIL");
  assert.deepEqual(retry2.scaffoldMeta.solvedSteps.map(s => s.key), ["+:8:2", "+:10:5"]);

  // Failing the target retry forces rotation to a distinct strategy next time.
  deck2.recordOutcome(retry2, {outcome: "answered", firstTry: false, wrongAnswers: [12]});
  deck2.next(5);
  deck2.next(6);
  deck2.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [12]});
  const rotated1 = deck2.next(7);
  const rotatedSteps = [rotated1.key];
  deck2.recordOutcome(rotated1, {outcome: "answered", firstTry: true, responseMs: 1200});
  const rotated2 = deck2.next(8);
  rotatedSteps.push(rotated2.key);
  if (rotated2.source === "scaffold") {
    deck2.recordOutcome(rotated2, {outcome: "answered", firstTry: true, responseMs: 1200});
    const rotatedRetry = deck2.next(9);
    assert.equal(rotatedRetry.key, "+:7:8");
    assert.notDeepEqual(rotatedSteps, ["+:8:2", "+:10:5"]);
  } else {
    assert.equal(rotated2.key, "+:7:8");
    assert.notDeepEqual(rotatedSteps, ["+:8:2", "+:10:5"]);
  }
});

test("subtraction walkthroughs pick targeted strategies in pure sub and mixed modes", () => {
  const runSequence = (target, wrong, {maximum = 18, operation = "sub", language = "en", practiceData = null} = {}) => {
    const deck = new AdaptiveDeck({maximum, operation, language, practiceData, rng: deterministicRng});
    deck.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [wrong]});
    const seq = [];
    for (let step = 2; step <= 6; step++) {
      const q = deck.next(step);
      seq.push(q.key);
      if (q.source === "scaffold-target") {
        return {strategyId: q.scaffoldMeta.strategyId, seq};
      }
      deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1500});
    }
    return {strategyId: null, seq};
  };

  // 13 - 8 answered 15 (SMALLER_FROM_LARGER) in pure sub -> 13 - 3 -> 10 - 5 -> 13 - 8
  assert.deepEqual(
    runSequence(makeFact("-", 13, 8), 15, {operation: "sub"}),
    {strategyId: "DOWN_OVER_10", seq: ["-:13:3", "-:10:5", "-:13:8"]},
  );

  // 15 - 8 answered 2 (FORGOT_ONES_RECOMBINE) in mixed -> 2 + 5 -> 15 - 8
  assert.deepEqual(
    runSequence(makeFact("-", 15, 8), 2, {operation: "mixed"}),
    {strategyId: "TAKE_FROM_10_SHORT", seq: ["+:2:5", "-:15:8"]},
  );

  // 15 - 8 answered 10 or 3 in pure sub -> 10 - 3 -> 15 - 8
  assert.deepEqual(
    runSequence(makeFact("-", 15, 8), 10, {operation: "sub"}),
    {strategyId: "DOWN_OVER_10_TAIL", seq: ["-:10:3", "-:15:8"]},
  );
  assert.deepEqual(
    runSequence(makeFact("-", 15, 8), 3, {operation: "sub"}),
    {strategyId: "DOWN_OVER_10_TAIL", seq: ["-:10:3", "-:15:8"]},
  );

  // 12 - 3 answered 10 (COUNT_BACK_FENCEPOST) in pure sub -> 12 - 2 -> 12 - 3
  assert.deepEqual(
    runSequence(makeFact("-", 12, 3), 10, {operation: "sub"}),
    {strategyId: "CONTRAST_NEIGHBOR_HIGH", seq: ["-:12:2", "-:12:3"]},
  );

  // 17 - 4 answered 3 (DROPPED_TEN) -> 17 - 7 -> 17 - 4 in sub, 10 + 3 -> 17 - 4 in mixed
  assert.deepEqual(
    runSequence(makeFact("-", 17, 4), 3, {operation: "sub"}),
    {strategyId: "KEEP_THE_TEN", seq: ["-:17:7", "-:17:4"]},
  );
  assert.deepEqual(
    runSequence(makeFact("-", 17, 4), 3, {operation: "mixed"}),
    {strategyId: "KEEP_THE_TEN_ADD", seq: ["+:10:3", "-:17:4"]},
  );

  // 17 - 4 answered 12 -> 7 - 4 -> 17 - 4
  assert.deepEqual(
    runSequence(makeFact("-", 17, 4), 12, {operation: "sub"}),
    {strategyId: "PLACE_VALUE_SUB", seq: ["-:7:4", "-:17:4"]},
  );

  // 9 - 7 answered 3 in seedling sub -> 9 - 8 -> 9 - 7
  assert.deepEqual(
    runSequence(makeFact("-", 9, 7), 3, {maximum: 10, operation: "sub"}),
    {strategyId: "CLOSE_DIFF_LADDER", seq: ["-:9:8", "-:9:7"]},
  );

  // 14 - 9 in pure sub -> 14 - 10 -> 14 - 9 (or 15 - 10 -> 14 - 9)
  const res14m9 = runSequence(makeFact("-", 14, 9), 6, {operation: "sub"});
  assert.ok(
    (res14m9.strategyId === "MINUS_10_COMPENSATION" && res14m9.seq.join(",") === "-:14:10,-:14:9") ||
      (res14m9.strategyId === "CONSTANT_DIFF_SHIFT" && res14m9.seq.join(",") === "-:15:10,-:14:9"),
    `Unexpected strategy for 14-9: ${JSON.stringify(res14m9)}`,
  );

  // 14 - 8 answered 7 (HALF_DOUBLE_SLIP) -> 14 - 7 -> 14 - 8
  assert.deepEqual(
    runSequence(makeFact("-", 14, 8), 7, {operation: "sub"}),
    {strategyId: "HALF_DOUBLE_SUB", seq: ["-:14:7", "-:14:8"]},
  );

  // 15 - 8 in mixed when 8 + 7 is mastered -> 8 + 7 -> 15 - 8
  assert.deepEqual(
    runSequence(makeFact("-", 15, 8), 11, {
      operation: "mixed",
      practiceData: {facts: {"+:8:7": masteredStats()}},
    }),
    {strategyId: "THINK_ADDITION", seq: ["+:8:7", "-:15:8"]},
  );
});

test("bridge failure aborts string, serves confidence reset, boosts prereqs, defers target, and enforces cooldown", () => {
  const deck = new AdaptiveDeck({maximum: 18, operation: "sub", language: "en", rng: deterministicRng});
  const target = makeFact("-", 15, 8);
  deck.next(1);
  deck.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [11]});

  const b1 = deck.next(2);
  assert.equal(b1.key, "-:15:5");
  deck.recordOutcome(b1, {outcome: "answered", firstTry: true, responseMs: 1200});

  const b2 = deck.next(3);
  assert.equal(b2.key, "-:10:3");
  assert.equal(prerequisiteFamilyFor(b2), "FRIENDS_OF_10_SUB");

  // Miss the bridge!
  deck.recordOutcome(b2, {outcome: "answered", firstTry: false, wrongAnswers: [6]});
  assert.equal(deck.activeString, null);
  assert.equal(deck.cooldownRemaining, 2);

  // Next question MUST be a confidence reset (never a nested scaffold).
  const q4 = deck.next(4);
  assert.equal(q4.source, "confidence");

  // Even if the child misses right away during cooldown, no new scaffold starts!
  deck.recordOutcome(q4, {outcome: "answered", firstTry: false, wrongAnswers: [0]});
  assert.equal(deck.activeString, null);

  // Subsequent normal draws should surface boosted FRIENDS_OF_10_SUB facts before target returns.
  const q5 = deck.next(5);
  assert.equal(q5.source, "prereq-boost");
  assert.equal(prerequisiteFamilyFor(q5), "FRIENDS_OF_10_SUB");

  // Target 15 - 8 was deferred to Q3 + 7 = Q10, missed bridge 10 - 3 to Q3 + 4 = Q7.
  assert.equal(deck.spacedReviews.get("-:10:3").due, 7);
  assert.equal(deck.spacedReviews.get("-:15:8").due, 10);
});

test("expanding spaced retrieval promotes clean reviews (+4 then +8) and rotates after retry miss", () => {
  const deck = new AdaptiveDeck({maximum: 18, operation: "add", language: "en", rng: deterministicRng});
  const target = makeFact("+", 7, 8);
  deck.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [14]});

  const b1 = deck.next(2);
  assert.equal(b1.key, "+:7:7");
  deck.recordOutcome(b1, {outcome: "answered", firstTry: true, responseMs: 1200});

  const retry = deck.next(3);
  assert.equal(retry.key, "+:7:8");
  assert.equal(retry.source, "scaffold-target");
  deck.recordOutcome(retry, {outcome: "answered", firstTry: true, responseMs: 1500});

  // Scheduled at Q3 + 4 = Q7, stage 1.
  assert.equal(deck.spacedReviews.get("+:7:8").due, 7);
  assert.equal(deck.spacedReviews.get("+:7:8").stage, 1);

  deck.next(4);
  deck.next(5);
  deck.next(6);
  const review1 = deck.next(7);
  assert.equal(review1.key, "+:7:8");
  assert.equal(review1.source, "spaced-review");
  assert.equal(review1.reviewStage, 1);

  // Clean pass promotes to Q7 + 8 = Q15, stage 2.
  deck.recordOutcome(review1, {outcome: "answered", firstTry: true, responseMs: 1600});
  assert.equal(deck.spacedReviews.get("+:7:8").due, 15);
  assert.equal(deck.spacedReviews.get("+:7:8").stage, 2);

  for (let n = 8; n <= 14; n++) deck.next(n);
  const review2 = deck.next(15);
  assert.equal(review2.key, "+:7:8");
  assert.equal(review2.reviewStage, 2);
  deck.recordOutcome(review2, {outcome: "answered", firstTry: true, responseMs: 1400});
  assert.equal(deck.spacedReviews.has("+:7:8"), false);
});

test("voice ASR noise filter ignores unconfirmed and non-number results but scaffolds confirmed wrong integers", () => {
  const target = makeFact("+", 7, 8);

  const deckNoise = new AdaptiveDeck({maximum: 18, operation: "add", rng: deterministicRng});
  deckNoise.recordOutcome(target, {
    outcome: "answered",
    firstTry: true,
    wrongAnswers: [],
    voiceMismatches: [14],
    helped: false,
    responseMs: 1800,
  });
  assert.equal(deckNoise.activeString, null);
  assert.equal(deckNoise.spacedReviews.has("+:7:8"), false);
  assert.equal(deckNoise.sessionStats.get("+:7:8").missed, 0);
  assert.equal(deckNoise.sessionStats.get("+:7:8").wrongAttempts, 0);

  // Repeated, slow, and non-numeric unconfirmed ASR mismatches are never recorded as wrong.
  const deckRepeated = new AdaptiveDeck({maximum: 18, operation: "add", rng: deterministicRng});
  deckRepeated.recordOutcome(target, {
    outcome: "answered",
    firstTry: true,
    wrongAnswers: [{number: 14, input: "voice", confirmed: false}, null, "hello", Number.NaN],
    voiceMismatches: [14, 14, "noise", null],
    helped: false,
    responseMs: 2200,
  });
  assert.equal(deckRepeated.activeString, null);
  assert.equal(deckRepeated.spacedReviews.has("+:7:8"), false);
  assert.equal(deckRepeated.sessionStats.get("+:7:8").missed, 0);
  assert.equal(deckRepeated.sessionStats.get("+:7:8").wrongAttempts, 0);

  // Helped + unconfirmed mismatch schedules a gentle fluency review, never error scaffolding or missed.
  const deckHelped = new AdaptiveDeck({maximum: 18, operation: "add", rng: deterministicRng});
  deckHelped.recordOutcome(target, {
    outcome: "answered",
    firstTry: true,
    wrongAnswers: [],
    voiceMismatches: [14],
    helped: true,
    responseMs: 2500,
  });
  assert.equal(deckHelped.activeString, null);
  assert.equal(deckHelped.spacedReviews.get("+:7:8")?.reason, "fluency");
  assert.equal(deckHelped.sessionStats.get("+:7:8").missed, 0);
  assert.equal(deckHelped.sessionStats.get("+:7:8").wrongAttempts, 0);

  // A confirmed integer wrong answer still records a miss and triggers error scaffolding.
  const deckConfirmed = new AdaptiveDeck({maximum: 18, operation: "add", rng: deterministicRng});
  deckConfirmed.recordOutcome(target, {
    outcome: "answered",
    firstTry: false,
    wrongAnswers: [{number: 14, input: "voice", confirmed: true}],
    voiceMismatches: [],
    helped: false,
    responseMs: 2200,
  });
  assert.notEqual(deckConfirmed.activeString, null);
  assert.equal(deckConfirmed.sessionStats.get("+:7:8").missed, 1);
  assert.equal(deckConfirmed.sessionStats.get("+:7:8").wrongAttempts, 1);
});

test("wrapping and low remaining time suppress new scaffolds and abort active strings cleanly", () => {
  const target = makeFact("-", 15, 8);

  const deckWrap = new AdaptiveDeck({maximum: 18, operation: "sub", rng: deterministicRng});
  deckWrap.recordOutcome(target, {
    outcome: "answered",
    firstTry: false,
    wrongAnswers: [11],
    wrapping: true,
  });
  assert.equal(deckWrap.activeString, null);
  assert.equal(deckWrap.spacedReviews.has("-:15:8"), true);

  const deckLowTime = new AdaptiveDeck({maximum: 18, operation: "sub", rng: deterministicRng});
  deckLowTime.recordOutcome(target, {
    outcome: "answered",
    firstTry: false,
    wrongAnswers: [11],
    remainingMs: 25000,
  });
  assert.equal(deckLowTime.activeString, null);

  const deckAbort = new AdaptiveDeck({maximum: 18, operation: "sub", rng: deterministicRng});
  deckAbort.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [11]});
  assert.notEqual(deckAbort.activeString, null);
  const nextAfterWrap = deckAbort.next(2, {wrapping: true});
  assert.equal(deckAbort.activeString, null);
  assert.notEqual(nextAfterWrap.source, "scaffold");
});

test("cross-session weak facts are seeded after Q1 and never on Q1", () => {
  const practiceData = {
    facts: {
      "-:15:8": weakStats({missed: 5, lastMissAt: 10000}),
      "-:14:9": weakStats({missed: 3, lastMissAt: 9500}),
      "-:13:7": weakStats({missed: 2, lastMissAt: 9000}),
    },
  };
  const deck = new AdaptiveDeck({maximum: 18, operation: "sub", practiceData, rng: deterministicRng});
  const q1 = deck.next(1);
  assert.equal(q1.source, "deck");
  assert.ok(computeFactMastery(q1.key, practiceData.facts[q1.key]) >= 0.65);

  deck.next(2);
  const q3 = deck.next(3);
  assert.equal(q3.source, "spaced-review");
  assert.equal(q3.key, "-:15:8");
  for (let n = 4; n <= 7; n++) deck.next(n);
  const q8 = deck.next(8);
  assert.equal(q8.source, "spaced-review");
  assert.equal(q8.key, "-:14:9");
  assert.equal(deck.spacedReviews.has("-:13:7"), false);
});

test("prerequisite family helpers respect operation and maximum constraints", () => {
  assert.deepEqual(factsForPrereqFamily("MINUS_10", {maximum: 18, operation: "add"}), []);
  assert.deepEqual(factsForPrereqFamily("MINUS_10", {maximum: 10, operation: "sub"}), []);
  const minus10 = factsForPrereqFamily("MINUS_10", {maximum: 18, operation: "sub"});
  assert.equal(minus10.length, 8);
  assert.ok(minus10.every(f => f.op === "-" && f.b === 10 && f.a >= 11 && f.a <= 18));
});

test("exhaustive property test: every fact in all 6 (operation, maximum) modes emits only valid, strictly isolated bridges", () => {
  const modes = ["add", "sub", "mixed"];
  const maximums = [10, 18];

  for (const operation of modes) {
    for (const maximum of maximums) {
      const facts = [];
      if (operation !== "sub") {
        for (let a = 0; a <= 9; a++) {
          for (let b = 0; b <= 9 && a + b <= maximum; b++) {
            facts.push(makeFact("+", a, b));
          }
        }
        if (maximum >= 18) {
          for (let b = 1; b <= 9; b++) facts.push(makeFact("+", 10, b));
          for (let a = 11; a <= 17; a++) {
            for (let b = 1; b <= 9 && a + b <= maximum; b++) {
              facts.push(makeFact("+", a, b));
            }
          }
        }
      }
      if (operation !== "add") {
        for (let a = 0; a <= maximum; a++) {
          for (let b = 0; b <= Math.min(9, a); b++) {
            facts.push(makeFact("-", a, b));
          }
        }
        if (maximum >= 18) {
          for (let a = 10; a <= maximum; a++) {
            facts.push(makeFact("-", a, 10));
          }
        }
      }

      for (const fact of facts) {
        const wrongSamples = [
          fact.answer + 1,
          Math.max(0, fact.answer - 1),
          fact.a,
          fact.b,
          0,
          10,
          fact.a + fact.b,
          Math.abs(fact.a - fact.b),
          null,
        ];
        for (const wrong of wrongSamples) {
          const diagnosis = diagnoseError(fact, wrong, {revealed: wrong === null});
          const candidates = generateCandidateStrategies(fact, diagnosis, {maximum, operation});
          for (const candidate of candidates) {
            assert.ok(candidate.bridges.length >= 1 && candidate.bridges.length <= 2);
            let prevKey = null;
            for (const bridge of candidate.bridges) {
              assert.ok(
                isValidFact(bridge, {maximum, operation, allowTenBridge: true}),
                `Invalid bridge ${bridge.key} for ${fact.key} in ${operation}/${maximum} (strategy ${candidate.id})`,
              );
              assert.notEqual(
                bridge.key,
                fact.key,
                `Target duplicated as bridge in ${candidate.id} for ${fact.key}`,
              );
              assert.notEqual(
                bridge.key,
                prevKey,
                `Adjacent duplicate bridge ${bridge.key} in ${candidate.id}`,
              );
              if (operation === "sub") assert.equal(bridge.op, "-");
              if (operation === "add") assert.equal(bridge.op, "+");
              prevKey = bridge.key;
            }
          }

          const chosen = selectStrategy(fact, diagnosis, {maximum, operation, rng: deterministicRng});
          if (chosen) {
            assert.ok(chosen.bridges.every(b => isValidFact(b, {maximum, operation, allowTenBridge: true})));
          }
        }
      }
    }
  }

  // OP_CONTRAST_ADD on 2 + 1 (w = 1) and OP_CONTRAST_SUB on 5 - 1 (w = 6) must not self-collide.
  const addContrast = generateCandidateStrategies(
    makeFact("+", 2, 1),
    diagnoseError(makeFact("+", 2, 1), 1),
    {maximum: 18, operation: "add"},
  ).find(c => c.id === "OP_CONTRAST_ADD");
  assert.deepEqual(addContrast?.bridges.map(b => b.key), ["+:3:1"]);

  const subContrast = generateCandidateStrategies(
    makeFact("-", 5, 1),
    diagnoseError(makeFact("-", 5, 1), 6),
    {maximum: 18, operation: "sub"},
  ).find(c => c.id === "OP_CONTRAST_SUB");
  assert.deepEqual(subContrast?.bridges.map(b => b.key), ["-:4:1"]);

  // diagnoseError returns consistent shape without unused secondaryTags.
  const subNullDiag = diagnoseError(makeFact("-", 15, 8), null, {revealed: true});
  assert.equal(subNullDiag.revealed, true);
  assert.equal("secondaryTags" in subNullDiag, false);
});

test("structuralDifficulty increases with larger numbers and bridging across 10", () => {
  const addChain = [
    makeFact("+", 1, 2),
    makeFact("+", 4, 5),
    makeFact("+", 5, 6),
    makeFact("+", 7, 8),
    makeFact("+", 8, 9),
  ].map(structuralDifficulty);
  for (let i = 1; i < addChain.length; i++) {
    assert.ok(
      addChain[i] > addChain[i - 1],
      `Expected addition difficulty strictly increasing: ${addChain.join(", ")}`,
    );
  }

  const subChain = [
    makeFact("-", 4, 1),
    makeFact("-", 6, 2),
    makeFact("-", 9, 4),
    makeFact("-", 17, 4),
    makeFact("-", 15, 8),
    makeFact("-", 17, 9),
  ].map(structuralDifficulty);
  for (let i = 1; i < subChain.length; i++) {
    assert.ok(
      subChain[i] > subChain[i - 1],
      `Expected subtraction difficulty strictly increasing: ${subChain.join(", ")}`,
    );
  }
});

test("no-record player receives purely random balanced deck draws without error bias", () => {
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "mixed",
    practiceData: null,
    rng: makeSeededRng(123),
  });
  assert.equal(deck.hasPlayerRecords(), false);

  const seen = new Set();
  let prevKey = null;
  let easyCount = 0;
  let hardCount = 0;
  for (let n = 1; n <= 40; n++) {
    const q = deck.next(n);
    assert.equal(q.source, "deck");
    assert.equal(q.difficultyBucket, "random");
    assert.notEqual(q.key, prevKey);
    prevKey = q.key;
    seen.add(q.key);
    const diff = structuralDifficulty(q);
    if (diff < 0.35) easyCount++;
    if (diff > 0.6) hardCount++;
  }
  assert.ok(seen.size >= 35, `Expected broad random coverage, got ${seen.size}`);
  assert.ok(easyCount >= 5 && hardCount >= 5, `Expected mix of easy (${easyCount}) and hard (${hardCount})`);
});

test("player with error records repeats error questions noticeably more often with spacing", () => {
  const errorKeys = ["-:6:3", "-:14:6", "-:10:3", "-:8:2", "-:10:4"];
  const facts = {};
  for (const key of errorKeys) {
    facts[key] = weakStats({results: 4, missed: 2, wrongAttempts: 3, lastMissAt: 9000, lastCleanAt: 1000});
  }
  for (let a = 2; a <= 12; a++) {
    for (let b = 0; b <= Math.min(2, a); b++) {
      const key = `-:${a}:${b}`;
      if (!facts[key]) facts[key] = masteredStats();
    }
  }
  const errorSet = new Set(errorKeys);
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "sub",
    practiceData: {facts},
    rng: makeSeededRng(7),
  });
  assert.equal(deck.hasPlayerRecords(), true);

  let errorHits = 0;
  let prevKey = null;
  const lastSeen = new Map();
  for (let n = 1; n <= 40; n++) {
    const q = deck.next(n);
    assert.notEqual(q.key, prevKey);
    if (q.source === "deck" && errorSet.has(q.key)) {
      errorHits++;
      if (lastSeen.has(q.key)) {
        const gap = n - lastSeen.get(q.key);
        assert.ok(gap > 4, `Error fact ${q.key} repeated too soon (gap=${gap})`);
      }
    }
    lastSeen.set(q.key, n);
    prevKey = q.key;
    // Simulate clean answers on spaced reviews so we measure normal deck weighting too.
    if (q.source === "spaced-review") {
      deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1800});
    }
  }
  assert.ok(errorHits >= 10, `Expected error questions to repeat >= 10/40 times, got ${errorHits}`);
});

test("small error set caps repetition rate and graduates out of error into developing then mastered", () => {
  const facts = {
    "+:7:8": {
      results: 3,
      cleanFirstTry: 2,
      cleanStreak: 0,
      missed: 1,
      wrongAttempts: 1,
      assisted: 1,
      lastMissAt: 8000,
      lastCleanAt: 5000,
    },
  };
  for (let a = 0; a <= 5; a++) {
    for (let b = 0; b <= 5; b++) {
      facts[`+:${a}:${b}`] = masteredStats();
    }
  }
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    practiceData: {facts},
    rng: makeSeededRng(99),
  });
  let hits = 0;
  let prevKey = null;
  for (let n = 1; n <= 30; n++) {
    const q = deck.next(n);
    assert.notEqual(q.key, prevKey);
    prevKey = q.key;
    if (q.key === "+:7:8" && q.source === "deck") hits++;
    if (q.source === "spaced-review") {
      deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1800});
    }
  }
  assert.ok(hits <= 8, `Single error fact should not spam the deck (got ${hits}/30)`);

  // Verify graduation via classifyFactRecord: error -> developing (5/6, streak 3) -> mastered (6/7, streak 4)
  assert.equal(classifyFactRecord("+:7:8", facts["+:7:8"]).bucket, "error");
  const developing = {
    results: 6,
    cleanFirstTry: 5,
    cleanStreak: 3,
    missed: 1,
    wrongAttempts: 1,
    assisted: 0,
    lastMissAt: 8000,
    lastCleanAt: 15000,
  };
  assert.equal(classifyFactRecord("+:7:8", developing).bucket, "developing");
  const mastered = {
    ...developing,
    results: 7,
    cleanFirstTry: 6,
    cleanStreak: 4,
    lastCleanAt: 19000,
  };
  assert.equal(classifyFactRecord("+:7:8", mastered).bucket, "mastered");
});

test("skill-level-adaptive unseen difficulty scales higher for strong players than struggling players", () => {
  const strugglingFacts = {};
  const strongFacts = {};
  // Seed only small/medium recorded facts so plenty of unseen facts span easy..hard.
  for (let a = 0; a <= 5; a++) {
    for (let b = 0; b <= 4; b++) {
      const key = `+:${a}:${b}`;
      strugglingFacts[key] = weakStats({results: 3, cleanFirstTry: 0, missed: 3, assisted: 2, wrongAttempts: 3});
      strongFacts[key] = masteredStats({results: 6, cleanFirstTry: 6, cleanStreak: 5});
    }
  }

  const measure = (practiceFacts, seed) => {
    const deck = new AdaptiveDeck({
      maximum: 18,
      operation: "add",
      practiceData: {facts: practiceFacts},
      rng: makeSeededRng(seed),
    });
    let unseenDiffSum = 0;
    let unseenCount = 0;
    let masteredCount = 0;
    for (let n = 1; n <= 80; n++) {
      const q = deck.next(n);
      if (q.source === "spaced-review") {
        deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1500});
        continue;
      }
      if (q.difficultyBucket === "unseen") {
        unseenDiffSum += structuralDifficulty(q);
        unseenCount++;
      } else if (q.difficultyBucket === "mastered") {
        masteredCount++;
      }
    }
    return {
      skill: deck.getPlayerSkillLevel(),
      avgUnseenDiff: unseenCount ? unseenDiffSum / unseenCount : 0,
      unseenCount,
      masteredCount,
    };
  };

  const weak = measure(strugglingFacts, 314);
  const strong = measure(strongFacts, 314);
  assert.ok(weak.skill < 0.5, `Expected struggling skill < 0.5, got ${weak.skill}`);
  assert.ok(strong.skill > 0.85, `Expected strong skill > 0.85, got ${strong.skill}`);
  assert.ok(
    strong.avgUnseenDiff > weak.avgUnseenDiff + 0.15,
    `Expected strong avg unseen diff (${strong.avgUnseenDiff.toFixed(3)}) > weak (${weak.avgUnseenDiff.toFixed(3)}) + 0.15`,
  );
});

test("AdaptiveDeck deep-clones practiceData.facts so external timing mutations do not alias", () => {
  const practiceData = {
    facts: {
      "+:4:5": masteredStats(),
    },
  };
  const deck = new AdaptiveDeck({maximum: 18, operation: "add", practiceData, rng: deterministicRng});
  assert.equal(classifyFactRecord("+:4:5", deck.initialFacts["+:4:5"]).bucket, "mastered");

  // Mutate the original PracticeStore-like object externally
  practiceData.facts["+:4:5"].timing.keyboard.normal.slow = 9;
  practiceData.facts["+:4:5"].cleanStreak = 0;

  assert.equal(deck.initialFacts["+:4:5"].timing.keyboard.normal.slow ?? 0, 0);
  assert.equal(deck.initialFacts["+:4:5"].cleanStreak, 5);
  assert.equal(classifyFactRecord("+:4:5", deck.initialFacts["+:4:5"]).bucket, "mastered");
});

test("pattern catalog includes user examples and satisfies bounds and operator isolation in all 6 modes", () => {
  const addCatalog = generatePatternCatalog({maximum: 18, operation: "add"});
  assert.ok(
    addCatalog.some(
      p => p.id === "STEP_BOTH_UP" && p.steps.map(s => s.key).join(",") === "+:1:2,+:2:3,+:3:4",
    ),
    "Expected 1+2, 2+3, 3+4 pattern in STEP_BOTH_UP",
  );
  assert.ok(
    addCatalog.some(
      p => p.id === "ADD_SAME_RIGHT" && p.steps.map(s => s.key).join(",") === "+:10:1,+:11:1,+:12:1",
    ),
    "Expected 10+1, 11+1, 12+1 pattern in ADD_SAME_RIGHT",
  );

  const subCatalog = generatePatternCatalog({maximum: 18, operation: "sub"});
  assert.ok(
    subCatalog.some(
      p => p.id === "SUB_COUNTDOWN_STEP" && p.steps.map(s => s.key).join(",") === "-:9:3,-:6:3,-:3:3",
    ),
    "Expected 9-3, 6-3, 3-3 pattern in SUB_COUNTDOWN_STEP",
  );

  const mixedCatalog = generatePatternCatalog({maximum: 18, operation: "mixed"});
  assert.ok(mixedCatalog.some(p => p.id === "FACT_FAMILY_TRIAD"));

  for (const operation of ["add", "sub", "mixed"]) {
    for (const maximum of [10, 18]) {
      const catalog = generatePatternCatalog({maximum, operation});
      assert.ok(catalog.length > 0, `Expected patterns for ${operation}/${maximum}`);
      for (const pattern of catalog) {
        assert.equal(pattern.steps.length, 3);
        const keys = new Set(pattern.steps.map(s => s.key));
        assert.equal(keys.size, 3, `Duplicate step in pattern ${pattern.id}`);
        for (const step of pattern.steps) {
          assert.ok(
            isValidFact(step, {maximum, operation, allowTeenAdd: true, allowZeroOperands: false}),
            `Invalid pattern step ${step.key} in ${pattern.id} (${operation}/${maximum})`,
          );
          if (operation === "sub") assert.equal(step.op, "-");
          if (operation === "add") assert.equal(step.op, "+");
        }
      }
    }
  }
});

test("pattern mini-string lifecycle: launches after cooldown, exposes solvedSteps trail, enforces 7-question cooldown, and rotates families", () => {
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "mixed",
    patternChance: 1,
    rng: makeSeededRng(2026),
  });

  // First 4 clean answers count down initial patternCooldown (4 -> 0), launching pattern after Q4.
  for (let n = 1; n <= 4; n++) {
    const q = deck.next(n);
    assert.notEqual(q.source, "pattern", `Pattern should not start on Q${n}`);
    deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1200});
  }

  const p1 = deck.next(5);
  assert.equal(p1.source, "pattern");
  assert.equal(p1.patternMeta.stepIndex, 0);
  assert.equal(p1.patternMeta.totalSteps, 3);
  assert.deepEqual(p1.patternMeta.solvedSteps, []);
  deck.recordOutcome(p1, {outcome: "answered", firstTry: true, responseMs: 1100});

  const p2 = deck.next(6);
  assert.equal(p2.source, "pattern");
  assert.equal(p2.patternMeta.stepIndex, 1);
  assert.deepEqual(p2.patternMeta.solvedSteps.map(s => s.key), [p1.key]);
  deck.recordOutcome(p2, {outcome: "answered", firstTry: true, responseMs: 1000});

  const p3 = deck.next(7);
  assert.equal(p3.source, "pattern");
  assert.equal(p3.patternMeta.stepIndex, 2);
  assert.deepEqual(p3.patternMeta.solvedSteps.map(s => s.key), [p1.key, p2.key]);
  deck.recordOutcome(p3, {outcome: "answered", firstTry: true, responseMs: 900});

  assert.equal(deck.activePattern, null);
  assert.equal(deck.patternCooldown, 7);

  // Next 7 questions MUST NOT be patterns.
  for (let n = 8; n <= 14; n++) {
    const q = deck.next(n);
    assert.notEqual(q.source, "pattern", `Cooldown violated at Q${n}`);
    deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1200});
  }

  // After 7 non-pattern questions, cooldown is 0 so another pattern can launch cleanly.
  const nextPattern = deck.next(15);
  assert.equal(nextPattern.source, "pattern");
  assert.equal(deck.recentPatternIds.length, 2);
});

test("miss inside a pattern aborts it, sets cooldown 6, and triggers error scaffolding (including teen addition)", () => {
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    patternChance: 0,
    rng: deterministicRng,
  });

  // Start a teen-addition pattern manually: 10+1, 11+1, 12+1
  deck.activePattern = {
    patternId: "ADD_SAME_RIGHT",
    steps: [makeFact("+", 10, 1), makeFact("+", 11, 1), makeFact("+", 12, 1)],
    cursor: 0,
    solvedSteps: [],
  };

  const s1 = deck.next(5);
  assert.equal(s1.key, "+:10:1");
  deck.recordOutcome(s1, {outcome: "answered", firstTry: true, responseMs: 1000});

  const s2 = deck.next(6);
  assert.equal(s2.key, "+:11:1");
  deck.recordOutcome(s2, {outcome: "answered", firstTry: true, responseMs: 1000});

  const s3 = deck.next(7);
  assert.equal(s3.key, "+:12:1");
  deck.recordOutcome(s3, {outcome: "answered", firstTry: false, wrongAnswers: [14]});

  assert.equal(deck.activePattern, null);
  assert.equal(deck.patternCooldown, 6);
  assert.notEqual(deck.activeString, null);
  assert.equal(deck.activeString.strategyId, "PLACE_VALUE_ADD");
  const bridge = deck.next(8);
  assert.equal(bridge.key, "+:2:1");
  assert.equal(bridge.source, "scaffold");
  deck.recordOutcome(bridge, {outcome: "answered", firstTry: true, responseMs: 1000});
  const retry = deck.next(9);
  assert.equal(retry.key, "+:12:1");
  assert.equal(retry.source, "scaffold-target");
});

test("patterns never preempt error scaffolding, respect round-ending guards, and abort cleanly on wrap", () => {
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    patternChance: 1,
    rng: makeSeededRng(17),
  });

  // Wrapping or remainingMs < 45000 blocks starting new patterns even when cooldown is 0.
  deck.patternCooldown = 0;
  const q1 = deck.next(1);
  deck.recordOutcome(q1, {outcome: "answered", firstTry: true, responseMs: 1000, wrapping: true});
  assert.equal(deck.activePattern, null);

  deck.recordOutcome(q1, {outcome: "answered", firstTry: true, responseMs: 1000, remainingMs: 40000});
  assert.equal(deck.activePattern, null);

  // Mid-pattern wrap aborts cleanly.
  deck.activePattern = {
    patternId: "STEP_BOTH_UP",
    steps: [makeFact("+", 1, 2), makeFact("+", 2, 3), makeFact("+", 3, 4)],
    cursor: 1,
    solvedSteps: [makeFact("+", 1, 2)],
  };
  const qAfterWrap = deck.next(5, {wrapping: true});
  assert.equal(deck.activePattern, null);
  assert.notEqual(qAfterWrap.source, "pattern");

  // Error scaffolding takes strict priority over patterns.
  const deckScaf = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    patternChance: 1,
    rng: deterministicRng,
  });
  deckScaf.activePattern = {
    patternId: "STEP_BOTH_UP",
    steps: [makeFact("+", 1, 2), makeFact("+", 2, 3), makeFact("+", 3, 4)],
    cursor: 1,
    solvedSteps: [makeFact("+", 1, 2)],
  };
  const target = makeFact("+", 7, 8);
  deckScaf.recordOutcome(target, {outcome: "answered", firstTry: false, wrongAnswers: [14]});
  assert.equal(deckScaf.next(6).source, "scaffold");
});

test("record-aware pattern selection picks harder patterns for strong players than struggling players", () => {
  const rngWeak = makeSeededRng(777);
  const rngStrong = makeSeededRng(777);
  let weakSum = 0;
  let strongSum = 0;
  const trials = 120;
  for (let i = 0; i < trials; i++) {
    const weakPattern = selectPatternString({
      maximum: 18,
      operation: "add",
      playerLevel: 0.25,
      hasRecords: true,
      rng: rngWeak,
    });
    const strongPattern = selectPatternString({
      maximum: 18,
      operation: "add",
      playerLevel: 0.92,
      hasRecords: true,
      rng: rngStrong,
    });
    weakSum += weakPattern.avgDifficulty;
    strongSum += strongPattern.avgDifficulty;
  }
  const weakAvg = weakSum / trials;
  const strongAvg = strongSum / trials;
  assert.ok(
    strongAvg > weakAvg + 0.12,
    `Expected strong pattern avg diff (${strongAvg.toFixed(3)}) > weak (${weakAvg.toFixed(3)}) + 0.12`,
  );
});

test("single mid-pattern miss continues the pattern unbroken, and a second miss aborts to scaffolding", () => {
  // Missing step 0 continues to step 1 with solvedSteps trail and schedules a pattern-miss review.
  const deck1 = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    patternChance: 0,
    rng: deterministicRng,
  });
  deck1.activePattern = {
    patternId: "ADD_SAME_RIGHT",
    steps: [makeFact("+", 10, 1), makeFact("+", 11, 1), makeFact("+", 12, 1)],
    cursor: 0,
    solvedSteps: [],
    misses: 0,
  };
  const p1 = deck1.next(5);
  assert.equal(p1.key, "+:10:1");
  deck1.recordOutcome(p1, {outcome: "answered", firstTry: false, wrongAnswers: [12]});
  assert.notEqual(deck1.activePattern, null);
  assert.equal(deck1.activeString, null);
  assert.equal(deck1.spacedReviews.get("+:10:1")?.due, 9);
  assert.equal(deck1.spacedReviews.get("+:10:1")?.reason, "pattern-miss");

  const p2 = deck1.next(6);
  assert.equal(p2.source, "pattern");
  assert.equal(p2.key, "+:11:1");
  assert.deepEqual(p2.patternMeta.solvedSteps.map(s => s.key), ["+:10:1"]);
  deck1.recordOutcome(p2, {outcome: "answered", firstTry: true, responseMs: 1100});

  const p3 = deck1.next(7);
  assert.equal(p3.source, "pattern");
  assert.equal(p3.key, "+:12:1");
  assert.deepEqual(p3.patternMeta.solvedSteps.map(s => s.key), ["+:10:1", "+:11:1"]);
  deck1.recordOutcome(p3, {outcome: "answered", firstTry: true, responseMs: 1000});
  assert.equal(deck1.activePattern, null);
  assert.equal(deck1.patternCooldown, 7);

  // Missing a second step in the same pattern aborts the pattern and triggers error scaffolding.
  const deck2 = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    patternChance: 0,
    rng: deterministicRng,
  });
  deck2.activePattern = {
    patternId: "ADD_SAME_RIGHT",
    steps: [makeFact("+", 10, 1), makeFact("+", 11, 1), makeFact("+", 12, 1)],
    cursor: 0,
    solvedSteps: [],
    misses: 0,
  };
  const s1 = deck2.next(5);
  deck2.recordOutcome(s1, {outcome: "answered", firstTry: false, wrongAnswers: [12]});
  assert.notEqual(deck2.activePattern, null);
  const s2 = deck2.next(6);
  assert.equal(s2.key, "+:11:1");
  deck2.recordOutcome(s2, {outcome: "answered", firstTry: false, wrongAnswers: [13]});
  assert.equal(deck2.activePattern, null);
  assert.equal(deck2.patternCooldown, 6);
  assert.notEqual(deck2.activeString, null);
  assert.equal(deck2.activeString.target.key, "+:11:1");
});

test("returning-player cleanStreak is preserved across sessions, broken on miss, and untouched by ASR glitch", () => {
  const practiceData = {
    facts: {
      "+:4:5": masteredStats({results: 6, cleanFirstTry: 6, cleanStreak: 5}),
      "+:6:7": {
        results: 5,
        cleanFirstTry: 4,
        cleanStreak: 2,
        missed: 1,
        wrongAttempts: 1,
        assisted: 0,
        lastMissAt: 2000,
        lastCleanAt: 6000,
      },
      "+:3:4": masteredStats({results: 4, cleanFirstTry: 4, cleanStreak: 4}),
      "+:5:6": masteredStats({results: 4, cleanFirstTry: 4, cleanStreak: 4}),
    },
  };
  const deck = new AdaptiveDeck({maximum: 18, operation: "add", practiceData, rng: deterministicRng});

  // One clean answer on mastered +:4:5 preserves streak boost and stays out of developing/error.
  const masteryBefore = deck.getMastery("+:4:5");
  deck.recordOutcome(makeFact("+", 4, 5), {outcome: "answered", firstTry: true, responseMs: 1200});
  assert.ok(deck.getMastery("+:4:5") >= masteryBefore);
  assert.equal(deck.sessionStats.get("+:4:5").streakBroken, false);
  // Confirm classification via a deck draw where only +:4:5 is eligible in its bucket check:
  const qCheck = deck.next(2);
  assert.notEqual(qCheck.difficultyBucket, "error");

  // Recovering error fact +:6:7 with initial cleanStreak=2 reaches 3 after 1 clean pass and graduates.
  assert.equal(classifyFactRecord("+:6:7", practiceData.facts["+:6:7"]).bucket, "error");
  deck.recordOutcome(makeFact("+", 6, 7), {outcome: "answered", firstTry: true, responseMs: 1200});
  assert.equal(deck.sessionStats.get("+:6:7").cleanStreak, 1);
  assert.equal(deck.sessionStats.get("+:6:7").streakBroken, false);
  // Verify graduation by checking combined stats directly via a single-fact deck draw check:
  const devDeck = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    practiceData: {
      facts: {
        "+:6:7": practiceData.facts["+:6:7"],
      },
    },
    rng: deterministicRng,
  });
  devDeck.recordOutcome(makeFact("+", 6, 7), {outcome: "answered", firstTry: true, responseMs: 1200});
  // Wait past cooldown; +:6:7 should be developing (5/6=0.833 < 0.85), NOT error.
  devDeck.spacedReviews.clear();
  for (let n = 1; n <= 10; n++) {
    const q = devDeck.next(n);
    if (q.key === "+:6:7" && q.source === "deck") {
      assert.equal(q.difficultyBucket, "developing");
    }
  }

  // Missing mastered +:3:4 breaks its streak immediately and drops mastery below initial.
  const m34Before = deck.getMastery("+:3:4");
  deck.recordOutcome(makeFact("+", 3, 4), {outcome: "answered", firstTry: false, wrongAnswers: [8]});
  assert.equal(deck.sessionStats.get("+:3:4").streakBroken, true);
  assert.equal(deck.sessionStats.get("+:3:4").cleanStreak, 0);
  assert.ok(deck.getMastery("+:3:4") < m34Before - 0.25);

  // Single fast unconfirmed ASR glitch on +:5:6 must not degrade mastery or record a miss.
  const m56Before = deck.getMastery("+:5:6");
  deck.recordOutcome(makeFact("+", 5, 6), {
    outcome: "answered",
    firstTry: true,
    wrongAnswers: [],
    voiceMismatches: [12],
    helped: false,
    responseMs: 1500,
  });
  const s56 = deck.sessionStats.get("+:5:6");
  assert.equal(s56.missed, 0);
  assert.equal(s56.wrongAttempts, 0);
  assert.equal(s56.streakBroken, false);
  assert.ok(deck.getMastery("+:5:6") >= m56Before);
});

test("cross-session seeding skips assisted-only facts with lastMissAt=0 and includes timedOut-only facts", () => {
  const practiceData = {
    facts: {
      "+:0:2": {
        results: 1,
        missed: 0,
        assisted: 1,
        cleanFirstTry: 0,
        cleanStreak: 0,
        lastMissAt: 0,
        lastCleanAt: 0,
      },
      "+:9:4": {
        results: 2,
        missed: 1,
        assisted: 0,
        cleanFirstTry: 1,
        cleanStreak: 1,
        lastMissAt: 5000,
        lastCleanAt: 6000,
      },
      "+:2:1": {
        results: 0,
        timedOut: 1,
        missed: 0,
        cleanFirstTry: 0,
        cleanStreak: 0,
        lastMissAt: 0,
        lastCleanAt: 0,
      },
    },
  };
  assert.equal(computeFactMastery("+:2:1", practiceData.facts["+:2:1"]), 0);

  const deck = new AdaptiveDeck({maximum: 18, operation: "add", practiceData, rng: deterministicRng});
  assert.equal(deck.spacedReviews.has("+:0:2"), false);
  assert.equal(deck.spacedReviews.has("+:2:1"), true);
  assert.equal(deck.spacedReviews.has("+:9:4"), true);
});

test("timedOut outcomes are not double-counted in recordOutcome or classifyFactRecord", () => {
  const onlyTimeout = classifyFactRecord("+:5:4", {
    results: 0,
    timedOut: 1,
    missed: 0,
    cleanFirstTry: 0,
    cleanStreak: 0,
  });
  assert.equal(onlyTimeout.bucket, "error");

  const missAndTimeout = classifyFactRecord("+:5:4", {
    results: 1,
    timedOut: 1,
    missed: 1,
    cleanFirstTry: 0,
    cleanStreak: 0,
  });
  assert.equal(missAndTimeout.bucket, "error");
  // effectiveMissed is clamped to effectiveResults (2), not 2 vs 1.
  const twoMisses = classifyFactRecord("+:5:4", {
    results: 2,
    timedOut: 0,
    missed: 2,
    cleanFirstTry: 0,
    cleanStreak: 0,
  });
  assert.equal(missAndTimeout.severity, twoMisses.severity);

  const deck = new AdaptiveDeck({maximum: 18, operation: "add", rng: deterministicRng});
  const fact = makeFact("+", 5, 4);
  deck.recordOutcome(fact, {outcome: "timedOut", firstTry: false, responseMs: null});
  const stats = deck.sessionStats.get("+:5:4");
  assert.equal(stats.timedOut, 1);
  assert.equal(stats.missed, 0);
  assert.equal(stats.results, 0);
  assert.equal(deck.getMastery("+:5:4"), 0);
});

test("sequence-aware rotation avoids repeating identical failed bridge sequences across aliased strategies", () => {
  const cases = [
    {fact: makeFact("+", 4, 6), wrong: 11, operation: "add"},
    {fact: makeFact("-", 12, 9), wrong: 4, operation: "sub"},
    {fact: makeFact("-", 14, 8), wrong: 7, operation: "sub"},
    {fact: makeFact("-", 11, 4), wrong: 8, operation: "sub"},
    {fact: makeFact("+", 4, 0), wrong: 5, operation: "add"},
  ];

  for (const {fact, wrong, operation} of cases) {
    const diag = diagnoseError(fact, wrong);
    const allSeqs = new Set(
      generateCandidateStrategies(fact, diag, {maximum: 18, operation}).map(c =>
        c.bridges.map(b => b.key).join("|"),
      ),
    );
    if (allSeqs.size < 2) continue;

    const deck = new AdaptiveDeck({maximum: 18, operation, language: "en", rng: deterministicRng});
    deck.recordOutcome(fact, {outcome: "answered", firstTry: false, wrongAnswers: [wrong]});
    assert.ok(deck.activeString, `Expected activeString for ${fact.key}`);
    const firstSeq = deck.activeString.sequenceKey;
    while (deck.activeString) {
      const step = deck.next(deck.questionNumber + 1);
      if (step.source === "scaffold-target") {
        deck.recordOutcome(step, {outcome: "answered", firstTry: false, wrongAnswers: [wrong]});
      } else {
        deck.recordOutcome(step, {outcome: "answered", firstTry: true, responseMs: 1200});
      }
    }

    // Clear cooldown & start a second scaffold for the same target/error.
    deck.cooldownRemaining = 0;
    deck.recordOutcome(fact, {outcome: "answered", firstTry: false, wrongAnswers: [wrong]});
    assert.ok(deck.activeString, `Expected second activeString for ${fact.key}`);
    assert.notEqual(
      deck.activeString.sequenceKey,
      firstSeq,
      `Expected distinct bridge sequence on rotation for ${fact.key}, both were ${firstSeq}`,
    );
  }
});

test("cold-start skill level shrinks toward 0.5 after a single easy clean record", () => {
  const deck = new AdaptiveDeck({
    maximum: 18,
    operation: "add",
    practiceData: {
      facts: {
        "+:2:3": masteredStats({results: 1, cleanFirstTry: 1, cleanStreak: 1}),
      },
    },
    rng: deterministicRng,
  });
  const level = deck.getPlayerSkillLevel();
  assert.ok(level > 0.5 && level < 0.7, `Expected shrunken skill level in (0.5, 0.7), got ${level}`);
});

test("selectPatternString avoids patterns containing lastKey or excludeKeys at any step", () => {
  const excludeKeys = new Set(["+:1:2", "+:2:3", "+:3:4", "+:5:5"]);
  const lastKey = "+:10:1";
  const rng = makeSeededRng(1234);
  for (let i = 0; i < 40; i++) {
    const chosen = selectPatternString({
      maximum: 18,
      operation: "add",
      excludeKeys,
      lastKey,
      rng,
    });
    assert.ok(chosen);
    for (const step of chosen.steps) {
      assert.notEqual(step.key, lastKey);
      assert.equal(excludeKeys.has(step.key), false, `Pattern ${chosen.id} included excluded key ${step.key}`);
    }
  }
});

test("spaced-review queue is capped at 4, skips non-deck fluency when busy, and never serves reviews back-to-back", () => {
  const deck = new AdaptiveDeck({maximum: 18, operation: "mixed", patternChance: 0, rng: deterministicRng});
  const facts = [
    makeFact("+", 3, 4),
    makeFact("+", 5, 6),
    makeFact("-", 12, 5),
    makeFact("-", 14, 6),
    makeFact("+", 7, 8),
  ];

  // Slow/helped outcomes fill up to 4 fluency reviews and cap at 4.
  facts.forEach((fact, idx) => {
    deck.questionNumber = idx + 1;
    deck.recordOutcome(fact, {outcome: "answered", firstTry: true, helped: true, responseMs: 9000});
  });
  assert.equal(deck.spacedReviews.size, 4);

  // Non-deck bridge fluency review (+:10:6) is skipped when queue is busy.
  deck.questionNumber = 6;
  deck.recordOutcome(makeFact("+", 10, 6), {outcome: "answered", firstTry: true, helped: true, responseMs: 9000});
  assert.equal(deck.spacedReviews.has("+:10:6"), false);

  // High-priority real miss evicts a fluency entry instead of growing past 4.
  deck.cooldownRemaining = 2; // prevent scaffold so it schedules retry directly
  deck.questionNumber = 7;
  deck.recordOutcome(makeFact("-", 15, 8), {outcome: "answered", firstTry: false, wrongAnswers: [11]});
  assert.equal(deck.spacedReviews.size, 4);
  assert.equal(deck.spacedReviews.get("-:15:8")?.reason, "retry");

  // Emitting due reviews interleaves at least one non-review question between consecutive reviews.
  const sources = [];
  const reasons = [];
  for (let n = 12; n <= 20; n++) {
    const q = deck.next(n);
    sources.push(q.source);
    if (q.source === "spaced-review") reasons.push(q.reviewReason);
    deck.recordOutcome(q, {outcome: "answered", firstTry: true, responseMs: 1200});
  }
  for (let i = 1; i < sources.length; i++) {
    assert.ok(
      !(sources[i] === "spaced-review" && sources[i - 1] === "spaced-review"),
      `Consecutive spaced-review questions detected: ${sources.join(", ")}`,
    );
  }
  assert.ok(reasons.includes("retry"), `Expected retry reviewReason, got ${reasons.join(", ")}`);
});

test("bridge pedagogy tuning uses larger addend for make-10 and narrows anchor-to-5", () => {
  // 6 + 8 makes 10 from larger addend 8 (8 + 2 -> 10 + 4).
  const make10 = generateCandidateStrategies(
    makeFact("+", 6, 8),
    diagnoseError(makeFact("+", 6, 8), 12),
    {maximum: 18, operation: "add", language: "zh"},
  ).find(c => c.id === "MAKE_10_BRIDGE");
  assert.deepEqual(make10?.bridges.map(b => b.key), ["+:8:2", "+:10:4"]);

  // 6 + 2 answered 5 prefers simple neighbor step 6 + 1 over 5 + 3.
  const chosen6p2 = selectStrategy(
    makeFact("+", 6, 2),
    diagnoseError(makeFact("+", 6, 2), 5),
    {maximum: 18, operation: "add", rng: deterministicRng},
  );
  assert.equal(chosen6p2?.id, "NEIGHBOR_STEP_ADD");
  assert.deepEqual(chosen6p2?.bridges.map(b => b.key), ["+:6:1"]);

  // 7 + 2 has neither addend adjacent to 5 so ANCHOR_TO_5_ADD is omitted.
  const cands7p2 = generateCandidateStrategies(
    makeFact("+", 7, 2),
    diagnoseError(makeFact("+", 7, 2), 6),
    {maximum: 18, operation: "add"},
  );
  assert.equal(cands7p2.some(c => c.id === "ANCHOR_TO_5_ADD"), false);
});

test("cross-session timedOut double-count guard uses seen/ended when available", () => {
  const singleQuestionMissThenTimeout = {
    seen: 1,
    results: 1,
    missed: 1,
    timedOut: 1,
    ended: 0,
    cleanFirstTry: 0,
    cleanStreak: 0,
  };
  const singleQuestionMissOnly = {
    seen: 1,
    results: 1,
    missed: 1,
    timedOut: 0,
    ended: 0,
    cleanFirstTry: 0,
    cleanStreak: 0,
  };
  const twoDistinctQuestions = {
    seen: 2,
    results: 1,
    missed: 1,
    timedOut: 1,
    ended: 0,
    cleanFirstTry: 0,
    cleanStreak: 0,
  };

  assert.deepEqual(
    classifyFactRecord("+:5:4", singleQuestionMissThenTimeout),
    classifyFactRecord("+:5:4", singleQuestionMissOnly),
  );
  assert.equal(
    computeFactMastery("+:5:4", singleQuestionMissThenTimeout),
    computeFactMastery("+:5:4", singleQuestionMissOnly),
  );
  // Two distinct observed questions keep both counts (lower severity difference checked via valid results).
  assert.equal(classifyFactRecord("+:5:4", twoDistinctQuestions).bucket, "error");
  // Confirm single miss+timeout matches single miss severity rather than double-counted 2-result case.
  assert.equal(
    classifyFactRecord("+:5:4", {
      ...singleQuestionMissThenTimeout,
      missed: 0,
      results: 1,
      timedOut: 1,
      seen: 2,
    }).severity < classifyFactRecord("+:5:4", singleQuestionMissThenTimeout).severity,
    true,
  );
});
