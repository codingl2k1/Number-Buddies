import test from "node:test";
import assert from "node:assert/strict";
import {
  QUICK_BONUS_WINDOWS,
  evaluateQuickBonus,
  formatResponseSeconds,
  getQuickBonusWindow,
} from "../resources/bonus.js";
import {cueMap} from "../resources/audio/effects.js";

test("Quick Answer Bonus requires ASR and first-try correct answers", () => {
  // Typed/keyboard answer never qualifies, even at 0 ms.
  assert.deepEqual(
    evaluateQuickBonus({usedAsr: false, firstTry: true, responseMs: 200, paceKey: "normal"}),
    {tier: "none", bonusStars: 0, baseStars: 2, totalStars: 2, responseMs: null},
  );
  // ASR answer after a wrong try never qualifies.
  assert.deepEqual(
    evaluateQuickBonus({usedAsr: true, firstTry: false, responseMs: 200, paceKey: "normal"}),
    {tier: "none", bonusStars: 0, baseStars: 1, totalStars: 1, responseMs: null},
  );
});

test("Quick Answer Bonus awards Lightning (+2) and Quick (+1) according to pace", () => {
  // Normal pace: lightning <= 1800ms, quick <= 3800ms
  assert.deepEqual(
    evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 0, paceKey: "normal"}),
    {tier: "lightning", bonusStars: 2, baseStars: 2, totalStars: 4, responseMs: 0},
  );
  assert.deepEqual(
    evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 1800, paceKey: "normal"}),
    {tier: "lightning", bonusStars: 2, baseStars: 2, totalStars: 4, responseMs: 1800},
  );
  assert.deepEqual(
    evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 2500, paceKey: "normal"}),
    {tier: "quick", bonusStars: 1, baseStars: 2, totalStars: 3, responseMs: 2500},
  );
  assert.deepEqual(
    evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 4200, paceKey: "normal"}),
    {tier: "none", bonusStars: 0, baseStars: 2, totalStars: 2, responseMs: 4200},
  );

  // Relaxed pace gives more time; fast pace is tighter.
  assert.equal(evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 2400, paceKey: "relaxed"}).tier, "lightning");
  assert.equal(evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 2400, paceKey: "fast"}).tier, "quick");
  assert.equal(evaluateQuickBonus({usedAsr: true, firstTry: true, responseMs: 2700, paceKey: "fast"}).tier, "none");
  assert.deepEqual(getQuickBonusWindow("unknown"), QUICK_BONUS_WINDOWS.normal);
});

test("formatResponseSeconds formats cleanly and bonus SFX cues exist", () => {
  assert.equal(formatResponseSeconds(0), "0.1s");
  assert.equal(formatResponseSeconds(850), "0.9s");
  assert.equal(formatResponseSeconds(2340), "2.3s");
  assert.equal(formatResponseSeconds(Infinity), "");
  assert.ok(Array.isArray(cueMap.quickBonus) && cueMap.quickBonus.length > 0);
  assert.ok(Array.isArray(cueMap.lightningBonus) && cueMap.lightningBonus.length > 0);
  assert.ok(Array.isArray(cueMap.quickLand) && cueMap.quickLand.length > 0);
});
