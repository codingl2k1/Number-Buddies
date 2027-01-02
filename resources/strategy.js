import {SLOW_ANSWER_MS} from "./practice.js";

export const SEEDLING_MAXIMUM = 10;

function shuffled(items, rng = Math.random) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(rng() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function weightedPick(entries, rng = Math.random) {
  if (!entries.length) return null;
  let total = 0;
  for (const entry of entries) {
    if (entry.weight > 0) total += entry.weight;
  }
  if (total <= 0) return entries[Math.floor(rng() * entries.length)];
  let target = rng() * total;
  for (const entry of entries) {
    if (entry.weight <= 0) continue;
    target -= entry.weight;
    if (target <= 0) return entry;
  }
  return entries[entries.length - 1];
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

export function structuralDifficulty(fact) {
  if (!fact || (fact.op !== "+" && fact.op !== "-")) return 0.5;
  const {op, a, b} = fact;
  const ans = Number.isInteger(fact.answer) ? fact.answer : op === "+" ? a + b : a - b;
  let score;
  if (op === "+") {
    score = 0.45 * (ans / 18) + 0.15 * (Math.min(a, b) / 9);
    if (a === 0 || b === 0) score -= 0.35;
    else if (a === 1 || b === 1) score -= 0.25;
    else if (a === b && ans <= 10) score -= 0.12;
    if (ans === 10) score -= 0.08;
    else if (a >= 10 && a - 10 + b < 10) score += 0.08;
    else if (ans > 10) score += 0.25;
  } else {
    score = 0.35 * (a / 18) + 0.20 * (Math.min(b, ans) / 9);
    if (b === 0 || a === b) score -= 0.35;
    else if (b === 1 || ans === 1) score -= 0.25;
    if (a > 10 && ans === 10) score -= 0.15;
    else if (a === 10) score -= 0.05;
    else if (a > 10 && ans < 10) score += 0.30;
    else if (a > 10 && ans > 10) score += 0.08;
  }
  return Math.max(0.05, Math.min(0.98, score));
}

function totalSlowCount(stats) {
  if (!stats || typeof stats !== "object") return 0;
  let count = stats.slowCount ?? 0;
  const timing = stats.timing;
  if (timing && typeof timing === "object") {
    for (const input of Object.values(timing)) {
      if (!input || typeof input !== "object") continue;
      for (const bucket of Object.values(input)) {
        if (bucket && typeof bucket === "object" && Number.isFinite(bucket.slow)) {
          count += bucket.slow;
        }
      }
    }
  }
  return count;
}

function effectiveFactCounts(stats) {
  const results = stats?.results ?? 0;
  const timedOut = stats?.timedOut ?? 0;
  const missed = stats?.missed ?? 0;
  const rawResults = results + timedOut;
  const maxObserved = Number.isInteger(stats?.seen)
    ? Math.max(results, timedOut, stats.seen - (stats.ended ?? 0))
    : rawResults;
  const effectiveResults = Math.min(rawResults, maxObserved);
  const uncountedTimeouts = Math.max(0, effectiveResults - results);
  const effectiveMissed = Math.min(effectiveResults, missed + uncountedTimeouts);
  return {effectiveResults, effectiveMissed};
}

export function classifyFactRecord(key, stats, pace = "normal") {
  void key;
  void pace;
  if (!stats || (!stats.results && !(stats.timedOut > 0))) {
    return {bucket: "unseen", severity: 0};
  }
  const {effectiveResults, effectiveMissed} = effectiveFactCounts(stats);
  const wrongAttempts = stats.wrongAttempts ?? 0;
  const assisted = stats.assisted ?? 0;
  const slowCount = totalSlowCount(stats);
  const cleanRate = (stats.cleanFirstTry ?? 0) / Math.max(1, effectiveResults);
  const missRate = effectiveMissed / Math.max(1, effectiveResults);
  const cleanStreak = stats.cleanStreak ?? 0;
  const recentlyMissed =
    (stats.lastMissAt ?? 0) > 0 && (stats.lastMissAt ?? 0) >= (stats.lastCleanAt ?? 0);

  if (
    (effectiveMissed > 0 || wrongAttempts > 0) &&
    (recentlyMissed || cleanStreak < 3 || cleanRate < 0.75)
  ) {
    const severity = Math.max(
      0.2,
      (recentlyMissed ? 1.2 : 0) +
        missRate * 1.5 +
        Math.min(0.8, wrongAttempts * 0.15) +
        Math.min(0.5, assisted * 0.08) +
        (1 - cleanRate) * 0.5 -
        cleanStreak * 0.25,
    );
    return {bucket: "error", severity};
  }

  if (
    (assisted > 0 && cleanStreak < 2) ||
    (slowCount > 0 && cleanStreak < 2) ||
    cleanRate < 0.85 ||
    cleanStreak < 2
  ) {
    const severity = Math.max(
      0.2,
      (1 - cleanRate) +
        (assisted / Math.max(1, effectiveResults)) * 0.8 +
        (slowCount / Math.max(1, effectiveResults)) * 0.6 +
        (cleanStreak === 0 ? 0.4 : 0.15),
    );
    return {bucket: "developing", severity};
  }

  return {bucket: "mastered", severity: 0};
}

function parseFactKey(key) {
  if (typeof key !== "string") return null;
  const parts = key.split(":");
  if (parts.length !== 3) return null;
  const [op, rawA, rawB] = parts;
  if (op !== "+" && op !== "-") return null;
  const a = Number(rawA);
  const b = Number(rawB);
  if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
  return makeFact(op, a, b);
}

export function makeFact(op, a, b) {
  const answer = op === "+" ? a + b : a - b;
  return {a, b, op, answer, key: `${op}:${a}:${b}`};
}

function hasZeroOperand({a, b}) {
  return a === 0 || b === 0;
}

export function isValidFact(fact, {
  maximum, operation, allowTenBridge = true, allowTeenAdd = false, allowZeroOperands = true,
}) {
  if (!fact || (fact.op !== "+" && fact.op !== "-")) return false;
  const {a, b, op, answer} = fact;
  if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(answer)) return false;
  if (answer < 0 || answer > maximum || a < 0 || a > maximum || b < 0 || b > maximum) return false;
  if (hasZeroOperand(fact) && (!allowZeroOperands || maximum > SEEDLING_MAXIMUM)) return false;
  if (operation === "add" && op !== "+") return false;
  if (operation === "sub" && op !== "-") return false;
  if (operation !== "add" && operation !== "sub" && operation !== "mixed") return false;
  if (op === "+") {
    if (a + b !== answer) return false;
    return (
      (a <= 9 && b <= 9) ||
      (allowTenBridge && a === 10 && b >= 1 && b <= 9 && answer <= maximum) ||
      (allowTeenAdd && a >= 10 && a < maximum && b >= 1 && b <= 9 && answer <= maximum)
    );
  }
  if (a - b !== answer || a < b) return false;
  return b <= 9 || (allowTenBridge && b === 10 && a >= 10 && a <= maximum);
}

export function prerequisiteFamilyFor(fact) {
  if (!fact) return null;
  const {op, a, b} = fact;
  if (op === "+" && a + b === 10 && a >= 1 && b >= 1) return "FRIENDS_OF_10_ADD";
  if (op === "-" && a === 10 && b >= 1 && b <= 9) return "FRIENDS_OF_10_SUB";
  if (op === "-" && a > 10 && a - b === 10) return "TEEN_TO_TEN";
  if (op === "-" && a > 10 && b === 10) return "MINUS_10";
  if ((op === "+" && a === b && a >= 2) || (op === "-" && a >= 4 && a % 2 === 0 && b === a / 2)) {
    return "DOUBLES_AND_HALVES";
  }
  return null;
}

export function factsForPrereqFamily(family, {maximum, operation}) {
  const allowTenBridge = family === "MINUS_10";
  const facts = [];
  if (family === "FRIENDS_OF_10_ADD") {
    for (let a = 1; a <= 9; a++) facts.push(makeFact("+", a, 10 - a));
  } else if (family === "FRIENDS_OF_10_SUB") {
    for (let b = 1; b <= 9; b++) facts.push(makeFact("-", 10, b));
  } else if (family === "TEEN_TO_TEN") {
    for (let a = 11; a <= maximum; a++) facts.push(makeFact("-", a, a - 10));
  } else if (family === "MINUS_10") {
    if (operation === "add" || maximum <= 10) return [];
    for (let a = 11; a <= maximum; a++) facts.push(makeFact("-", a, 10));
  } else if (family === "DOUBLES_AND_HALVES") {
    if (operation !== "sub") {
      for (let k = 2; k <= 9; k++) facts.push(makeFact("+", k, k));
    }
    if (operation !== "add") {
      for (let k = 2; k <= 9; k++) facts.push(makeFact("-", 2 * k, k));
    }
  }
  return facts.filter(fact => isValidFact(fact, {maximum, operation, allowTenBridge, allowZeroOperands: false}));
}

function structuralPrior(fact) {
  const {op, a, b, answer} = fact;
  if (
    b === 0 ||
    a === 0 ||
    b === 1 ||
    (op === "+" && a === 1) ||
    (op === "-" && (a === b || a - b === 1 || b === 10 || a - b === 10)) ||
    (op === "+" && a === 10)
  ) {
    return 0.85;
  }
  if (
    (op === "+" && a === b && answer <= 10) ||
    (op === "-" && a % 2 === 0 && b === a / 2 && a <= 10) ||
    (op === "+" && a + b === 10) ||
    (op === "-" && a === 10)
  ) {
    return 0.72;
  }
  if ((op === "+" && answer <= 10) || (op === "-" && (a <= 10 || (a > 10 && answer > 10)))) {
    return 0.55;
  }
  if ((op === "+" && answer > 10) || (op === "-" && a > 10 && a % 2 === 0 && b === a / 2)) {
    return 0.35;
  }
  return 0.25;
}

function averageUnassistedMs(factStats) {
  if (Number.isFinite(factStats.avgMs) && factStats.avgMs >= 0) return factStats.avgMs;
  if (factStats.timedCount > 0 && Number.isFinite(factStats.totalMs) && factStats.totalMs >= 0) {
    return factStats.totalMs / factStats.timedCount;
  }
  const timing = factStats.timing;
  if (!timing || typeof timing !== "object") return null;
  let totalMs = 0;
  let count = 0;
  for (const input of Object.values(timing)) {
    if (!input || typeof input !== "object") continue;
    for (const bucket of Object.values(input)) {
      if (!bucket || typeof bucket !== "object") continue;
      if (bucket.unassisted > 0 && Number.isFinite(bucket.unassistedMs)) {
        totalMs += bucket.unassistedMs;
        count += bucket.unassisted;
      } else if (bucket.count > 0 && Number.isFinite(bucket.totalMs)) {
        totalMs += bucket.totalMs;
        count += bucket.count;
      }
    }
  }
  return count > 0 ? totalMs / count : null;
}

export function computeFactMastery(key, factStats, pace = "normal") {
  const fact = parseFactKey(key);
  if (!fact) return 0.5;
  const {effectiveResults} = effectiveFactCounts(factStats);
  if (!factStats || effectiveResults <= 0) return structuralPrior(fact);

  const accuracy = (factStats.cleanFirstTry ?? 0) / effectiveResults;
  const streakBoost = Math.min(0.25, (factStats.cleanStreak ?? 0) * 0.08);
  const recencyPenalty =
    (factStats.lastMissAt ?? 0) > (factStats.lastCleanAt ?? 0) ||
    ((factStats.timedOut ?? 0) > 0 && (factStats.cleanStreak ?? 0) === 0)
      ? 0.25
      : 0;
  const avgMs = averageUnassistedMs(factStats);
  const slowMs = SLOW_ANSWER_MS[pace] ?? SLOW_ANSWER_MS.normal ?? 6000;
  const speedBonus = avgMs !== null && avgMs < slowMs * 0.7 ? 0.10 : 0;

  return clamp01(accuracy + streakBoost - recencyPenalty + speedBonus);
}

function subtractionZone(a, b, ans) {
  if (b === 0 || a === b || (b === 1 && a <= 10) || (a > 10 && a - b === 10)) return "identity";
  if (a <= 10) return "within10";
  if (a > 10 && ans > 10) return "teenNoRegroup";
  return "teenBridge";
}

export function diagnoseError(question, wrongNumber, {revealed = false} = {}) {
  const {op, a, b} = question;
  const ans = Number.isInteger(question.answer) ? question.answer : op === "+" ? a + b : a - b;
  const w = Number.isInteger(wrongNumber) ? wrongNumber : null;

  if (op === "-") {
    const zone = subtractionZone(a, b, ans);
    if (w === null) {
      return {
        tag: zone === "identity" && (b === 0 || a === b) ? "ZERO_OR_SELF_SUB" : "ZONE_GENERAL_MISS",
        wrongNumber: null,
        zone,
        revealed,
      };
    }
    const ones = a - 10;
    const rem = b - ones;
    let tag = "ZONE_GENERAL_MISS";
    if (b > 0 && w === a + b) {
      tag = "OP_CONFUSION";
    } else if (b === 0 || a === b) {
      tag = "ZERO_OR_SELF_SUB";
    } else if (a > 10 && b > ones && w === 10 + rem) {
      tag = "SMALLER_FROM_LARGER";
    } else if (a > 10 && ans >= 10 && w === ans - 10) {
      tag = "DROPPED_TEN";
    } else if (a > 10 && ans < 9 && w === 10) {
      tag = "STOPPED_AT_TEN";
    } else if (a > 10 && ans < 10 && w === 10 - b && w !== ans) {
      tag = "FORGOT_ONES_RECOMBINE";
    } else if (a > 10 && ans < 10 && w === rem && w !== ans) {
      tag = "ANSWERED_REMAINDER";
    } else if (a > 10 && ans < 10 && w >= 10 && w < a && w !== ans + 1) {
      tag = "STUCK_IN_TEENS";
    } else if (
      (a % 2 === 0 && Math.abs(b - a / 2) === 1 && w === a / 2) ||
      (a % 2 === 1 &&
        (b === (a - 1) / 2 || b === (a + 1) / 2) &&
        (w === (a - 1) / 2 || w === (a + 1) / 2) &&
        w !== ans)
    ) {
      tag = "HALF_DOUBLE_SLIP";
    } else if (w === ans + 1) {
      tag = "COUNT_BACK_FENCEPOST";
    } else if (w === ans - 1) {
      tag = "SUB_OFF_BY_1_LOW";
    } else if (b > 0 && (w === a || w === b) && w !== ans) {
      tag = "OPERAND_INTRUSION";
    }
    return {tag, wrongNumber: w, zone, revealed};
  }

  const zone = a === 0 || b === 0 ? "identity" : ans > 10 ? "bridge10" : "within10";
  if (w === null) {
    return {
      tag: zone === "identity" ? "ZERO_IDENTITY" : zone === "bridge10" ? "DECADE_CROSS_FAIL" : "WITHIN_10_GAP",
      wrongNumber: null,
      zone,
      revealed,
    };
  }
  let tag;
  if (a > 0 && b > 0 && w === Math.abs(a - b) && w !== ans) {
    tag = "OP_CONFUSION";
  } else if (a === 0 || b === 0) {
    tag = "ZERO_IDENTITY";
  } else if (Math.abs(a - b) === 1 && Math.min(a, b) >= 2 && (w === 2 * a || w === 2 * b)) {
    tag = "DOUBLE_SLIP";
  } else if (Math.abs(w - ans) === 1) {
    tag = "CLOSE_MISS";
  } else if (a > 0 && b > 0 && (w === a || w === b)) {
    tag = "OPERAND_INTRUSION";
  } else if (ans > 10) {
    tag = "DECADE_CROSS_FAIL";
  } else {
    tag = "WITHIN_10_GAP";
  }
  return {tag, wrongNumber: w, zone, revealed};
}

export function generateCandidateStrategies(
  question,
  diagnosis,
  {
    maximum, operation, language = "en", getMastery = key => computeFactMastery(key, null),
    allowZeroOperands = true,
  } = {},
) {
  const {op, a, b} = question;
  const ans = Number.isInteger(question.answer) ? question.answer : op === "+" ? a + b : a - b;
  const target = makeFact(op, a, b);
  const tag = diagnosis?.tag;
  const w = diagnosis?.wrongNumber ?? null;
  const zone = diagnosis?.zone;
  const candidates = [];
  const bounds = {maximum, operation, allowZeroOperands};

  const pushCandidate = (id, bridges, diagnosticFit, curriculumBonus = 0) => {
    if (!Array.isArray(bridges) || bridges.length === 0) return;
    for (let i = 0; i < bridges.length; i++) {
      const bridge = bridges[i];
      if (!isValidFact(bridge, bounds)) return;
      if (bridge.key === target.key) return;
      if (i > 0 && bridge.key === bridges[i - 1].key) return;
    }
    candidates.push({id, bridges, target, diagnosticFit, curriculumBonus});
  };

  if (op === "+") {
    // 0. PLACE_VALUE_ADD (teen non-regrouping / teen addition pattern steps like 12 + 1 -> 2 + 1 -> 12 + 1)
    if (a > 10 && a + b <= maximum && b <= 9) {
      pushCandidate("PLACE_VALUE_ADD", [makeFact("+", a - 10, b)], 0.94);
    }

    // 1. OP_CONTRAST_ADD
    if (tag === "OP_CONFUSION") {
      const bridge =
        b !== 1 && a + 1 <= maximum && a <= 9
          ? makeFact("+", a, 1)
          : a === 2 && b === 1
            ? makeFact("+", 3, 1)
            : makeFact("+", 2, 1);
      pushCandidate("OP_CONTRAST_ADD", [bridge], 1.0);
    }

    // 2. ZERO_PATTERN_ADD
    if (a === 0 || b === 0) {
      const k = a === 3 || b === 3 ? 4 : 3;
      const bridge = b === 0 ? makeFact("+", k, 0) : makeFact("+", 0, k);
      pushCandidate("ZERO_PATTERN_ADD", [bridge], 1.0);
    }

    // 3. NEAR_DOUBLE
    if (Math.abs(a - b) === 1 && Math.min(a, b) >= 2) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      let d;
      if (w === 2 * hi && 2 * hi <= maximum && hi <= 9) {
        d = hi;
      } else if (w === 2 * lo) {
        d = lo;
      } else if (2 * hi <= maximum && hi <= 9 && getMastery(`+:${hi}:${hi}`) > getMastery(`+:${lo}:${lo}`)) {
        d = hi;
      } else {
        d = lo;
      }
      const fit = tag === "DOUBLE_SLIP" ? 1.0 : tag === "CLOSE_MISS" ? 0.88 : 0.78;
      pushCandidate("NEAR_DOUBLE", [makeFact("+", d, d)], fit, language === "en" ? 0.06 : 0);
    }

    // 4. DOUBLE_PLUS_2
    if (Math.abs(a - b) === 2 && Math.min(a, b) >= 2) {
      const mid = (a + b) / 2;
      const fit = tag === "CLOSE_MISS" ? 0.85 : 0.76;
      pushCandidate("DOUBLE_PLUS_2", [makeFact("+", mid, mid)], fit);
    }

    // 5. PLUS_9_COMPENSATION
    if ((a === 9 || b === 9) && ans > 10 && maximum >= 18) {
      const other = a === 9 ? b : a;
      const fit = tag === "DECADE_CROSS_FAIL" ? 0.88 : tag === "CLOSE_MISS" ? 0.78 : 0.72;
      pushCandidate("PLUS_9_COMPENSATION", [makeFact("+", 10, other - 1)], fit);
    }

    // 6. MAKE_10_BRIDGE & 7. MAKE_10_SPLIT
    if (ans > 10 && a < 10 && b < 10 && maximum >= 18) {
      const base = a >= b ? a : b;
      const other = base === a ? b : a;
      const n = 10 - base;
      const r = other - n;
      if (n >= 1 && r >= 1) {
        const fitBridge = tag === "DECADE_CROSS_FAIL" ? 0.95 : tag === "CLOSE_MISS" ? 0.72 : tag === "DOUBLE_SLIP" ? 0.65 : 0.72;
        pushCandidate(
          "MAKE_10_BRIDGE",
          [makeFact("+", base, n), makeFact("+", 10, r)],
          fitBridge,
          language === "zh" ? 0.08 : 0,
        );
        const fitSplit = tag === "DECADE_CROSS_FAIL" ? 0.82 : tag === "CLOSE_MISS" ? 0.62 : tag === "DOUBLE_SLIP" ? 0.55 : 0.62;
        pushCandidate("MAKE_10_SPLIT", [makeFact("+", base, n), makeFact("+", n, r)], fitSplit);
      }
    }

    // 8. COMMUTATIVE_FLIP
    if (a < b && a >= 1 && (b - a >= 2 || getMastery(`+:${b}:${a}`) >= 0.7)) {
      const fit =
        tag === "WITHIN_10_GAP" && b - a >= 2
          ? 0.86
          : (tag === "CLOSE_MISS" || tag === "DECADE_CROSS_FAIL") && b - a >= 3
            ? 0.80
            : 0.68;
      pushCandidate("COMMUTATIVE_FLIP", [makeFact("+", b, a)], fit);
    }

    // 9. ANCHOR_TO_5_ADD
    if (
      ans > 5 &&
      ans <= 10 &&
      a !== 5 &&
      b !== 5 &&
      (a === 4 || a === 6 || b === 4 || b === 6)
    ) {
      const fit = tag === "WITHIN_10_GAP" ? 0.72 : 0.62;
      pushCandidate("ANCHOR_TO_5_ADD", [makeFact("+", 5, ans - 5)], fit);
    }

    // 10. NEIGHBOR_STEP_ADD
    if (a >= 2 || b >= 2) {
      let bridge;
      if (a >= 2 && b >= 2 && a > b && getMastery(`+:${a - 1}:${b}`) > getMastery(`+:${a}:${b - 1}`) + 0.15) {
        bridge = makeFact("+", a - 1, b);
      } else if (b >= 2) {
        bridge = makeFact("+", a, b - 1);
      } else {
        bridge = makeFact("+", a - 1, b);
      }
      const fit =
        tag === "CLOSE_MISS"
          ? w === ans - 1
            ? 0.92
            : 0.84
          : tag === "OPERAND_INTRUSION"
            ? 0.75
            : tag === "WITHIN_10_GAP"
              ? 0.65
              : 0.45;
      pushCandidate("NEIGHBOR_STEP_ADD", [bridge], fit);
    }

    return candidates;
  }

  // Subtraction pathways
  const o = a - 10;
  const r = b - o;

  // 1. OP_CONTRAST_SUB
  if (tag === "OP_CONFUSION") {
    const bridge =
      a >= 2 && b !== 1
        ? makeFact("-", a, 1)
        : a === 5 && b === 1
          ? makeFact("-", 4, 1)
          : makeFact("-", 5, 1);
    pushCandidate("OP_CONTRAST_SUB", [bridge], 1.0);
  }

  // 2. ZERO_OR_SELF_SUB
  if (b === 0 || a === b) {
    const k = a === 3 ? 4 : 3;
    const bridge = b === 0 ? makeFact("-", k, 0) : makeFact("-", k, k);
    pushCandidate("ZERO_OR_SELF_SUB", [bridge], 1.0);
  }

  // 3. MINUS_1_PATTERN
  if (b === 1 && a >= 2 && a <= 10) {
    const k = a === 4 ? 5 : 4;
    pushCandidate("MINUS_1_PATTERN", [makeFact("-", k, 1)], 0.90);
  }

  // 4. TEEN_TO_TEN_PATTERN
  if (a > 10 && a - b === 10) {
    const t = a === 12 ? (maximum >= 13 ? 13 : 11) : 12;
    pushCandidate("TEEN_TO_TEN_PATTERN", [makeFact("-", t, t - 10)], 0.92);
    if (operation === "mixed") {
      pushCandidate("TEEN_TO_TEN_ADD", [makeFact("+", 10, b)], 0.94);
    }
  }

  // 5. PLACE_VALUE_SUB (Zone 3)
  if (a > 10 && ans > 10) {
    const fit = tag === "DROPPED_TEN" ? 0.55 : 0.94;
    pushCandidate("PLACE_VALUE_SUB", [makeFact("-", a - 10, b)], fit);
  }

  // 6. KEEP_THE_TEN (Zone 3)
  if (a > 10 && ans > 10) {
    if (operation === "mixed") {
      const fitAdd = tag === "DROPPED_TEN" ? 1.0 : 0.78;
      pushCandidate("KEEP_THE_TEN_ADD", [makeFact("+", 10, ans - 10)], fitAdd);
    }
    const fitSub = tag === "DROPPED_TEN" ? 1.0 : 0.68;
    pushCandidate("KEEP_THE_TEN", [makeFact("-", a, a - 10)], fitSub);
  }

  const isSpecialSubTag =
    tag === "STOPPED_AT_TEN" ||
    tag === "ANSWERED_REMAINDER" ||
    tag === "FORGOT_ONES_RECOMBINE" ||
    tag === "HALF_DOUBLE_SLIP" ||
    tag === "OP_CONFUSION";

  // 7. DOWN_OVER_10 (Zone 4)
  if (a > 10 && ans < 10 && o >= 1 && r >= 1) {
    const fit =
      tag === "HALF_DOUBLE_SLIP" ||
      tag === "OP_CONFUSION" ||
      tag === "STOPPED_AT_TEN" ||
      tag === "ANSWERED_REMAINDER"
        ? 0.55
        : tag === "SMALLER_FROM_LARGER" || tag === "STUCK_IN_TEENS"
          ? 1.0
          : tag === "ZONE_GENERAL_MISS"
            ? 0.92
            : tag === "FORGOT_ONES_RECOMBINE"
              ? operation === "sub"
                ? 0.85
                : 0.70
              : tag === "COUNT_BACK_FENCEPOST" || tag === "SUB_OFF_BY_1_LOW"
                ? 0.76
                : 0.78;
    pushCandidate(
      "DOWN_OVER_10",
      [makeFact("-", a, o), makeFact("-", 10, r)],
      fit,
      language === "en" ? 0.08 : 0.05,
    );

    // 8. DOWN_OVER_10_TAIL
    const fitTail = tag === "STOPPED_AT_TEN" || tag === "ANSWERED_REMAINDER" ? 1.0 : 0.58;
    pushCandidate("DOWN_OVER_10_TAIL", [makeFact("-", 10, r)], fitTail);

    // 9. DOWN_OVER_10_SPLIT
    if (o >= 2 && r >= 1) {
      const fitSplit = isSpecialSubTag
        ? 0.55
        : tag === "ZONE_GENERAL_MISS" || tag === "STUCK_IN_TEENS"
          ? 0.80
          : tag === "SMALLER_FROM_LARGER"
            ? 0.74
            : 0.65;
      pushCandidate("DOWN_OVER_10_SPLIT", [makeFact("-", b, o), makeFact("-", 10, r)], fitSplit);
    }
  }

  // 10. MINUS_10_COMPENSATION (Zone 4)
  if (a > 10 && ans < 10 && (b === 9 || (b === 8 && a >= 12))) {
    const bridges =
      b === 9
        ? [makeFact("-", a, 10)]
        : getMastery(`-:${a}:9`) >= 0.7
          ? [makeFact("-", a, 10)]
          : [makeFact("-", a, 10), makeFact("-", a, 9)];
    const fit = isSpecialSubTag ? 0.55 : b === 9 ? 0.94 : 0.82;
    pushCandidate("MINUS_10_COMPENSATION", bridges, fit, language === "en" ? 0.06 : 0);
  }

  // 11. CONSTANT_DIFF_SHIFT (Zone 4)
  if (a > 10 && ans < 10 && ((b === 9 && a + 1 <= maximum) || (b === 8 && a + 2 <= maximum))) {
    const shift = 10 - b;
    const fit = isSpecialSubTag ? 0.55 : b === 9 ? 0.86 : 0.78;
    pushCandidate("CONSTANT_DIFF_SHIFT", [makeFact("-", a + shift, 10)], fit);
  }

  // 12. HALF_DOUBLE_SUB (Zones 2 & 4)
  if (a % 2 === 0 && a >= 4 && Math.abs(b - a / 2) === 1) {
    const fit =
      tag === "HALF_DOUBLE_SLIP"
        ? 1.0
        : tag === "COUNT_BACK_FENCEPOST" || tag === "SUB_OFF_BY_1_LOW"
          ? 0.88
          : 0.82;
    pushCandidate("HALF_DOUBLE_SUB", [makeFact("-", a, a / 2)], fit, language === "en" ? 0.06 : 0);
  } else if (a % 2 === 1 && a >= 5 && (b === (a - 1) / 2 || b === (a + 1) / 2)) {
    const k = (a - 1) / 2;
    const candA = makeFact("-", 2 * k, k);
    const candBValid = b === k + 1 && 2 * k + 2 <= maximum && k + 1 <= 9;
    const candB = candBValid ? makeFact("-", 2 * k + 2, k + 1) : null;
    const useB =
      candB &&
      (w === k + 1 || getMastery(candB.key) > getMastery(candA.key) + 0.1);
    const fit =
      tag === "HALF_DOUBLE_SLIP"
        ? 1.0
        : tag === "COUNT_BACK_FENCEPOST" || tag === "SUB_OFF_BY_1_LOW"
          ? 0.88
          : 0.82;
    pushCandidate("HALF_DOUBLE_SUB", [useB ? candB : candA], fit, language === "en" ? 0.06 : 0);
  }

  // 13. TEN_NEIGHBOR (Zone 4 when a === 11)
  if (a === 11 && ans < 10 && b >= 2) {
    const fit = tag === "SUB_OFF_BY_1_LOW" ? 0.94 : 0.84;
    pushCandidate("TEN_NEIGHBOR", [makeFact("-", 10, b)], fit);
  }

  // 14. CLOSE_DIFF_LADDER (Zones 2 & 4)
  if (ans >= 2 && ans <= 3 && b >= 4 && b + 1 <= a && b + 1 <= 10) {
    const fit = ans === 2 ? 0.94 : 0.86;
    pushCandidate("CLOSE_DIFF_LADDER", [makeFact("-", a, b + 1)], fit);
  }

  // 15. SUB_COMPLEMENT_PAIR (Zones 2 & 4)
  if (
    ans >= 1 &&
    ans < b &&
    ans <= 9 &&
    (a <= 10 || ans <= 3 || getMastery(`-:${a}:${ans}`) >= 0.7)
  ) {
    const fit = a === 10 || ans <= 3 ? 0.90 : a <= 10 ? 0.82 : 0.74;
    pushCandidate("SUB_COMPLEMENT_PAIR", [makeFact("-", a, ans)], fit);
  }

  // 16. SUB_ANCHOR_5 (Zone 2)
  if (a >= 6 && a <= 9 && ans >= 1 && ans < 5) {
    const over5 = a - 5;
    const rem5 = b - over5;
    if (over5 >= 1 && rem5 >= 1) {
      const bridges = rem5 === 1 ? [makeFact("-", a, over5)] : [makeFact("-", a, over5), makeFact("-", 5, rem5)];
      const fit = tag === "ZONE_GENERAL_MISS" ? 0.86 : tag === "COUNT_BACK_FENCEPOST" ? 0.76 : 0.70;
      pushCandidate("SUB_ANCHOR_5", bridges, fit);
    }
  }

  // 17. CONTRAST_NEIGHBOR_HIGH
  if (b >= 2) {
    const bridge = makeFact("-", a, b - 1);
    let fit;
    if (tag === "COUNT_BACK_FENCEPOST") {
      fit = a - (b - 1) === 10 || a <= 10 || b <= 4 || getMastery(bridge.key) >= 0.65 ? 0.96 : 0.72;
    } else if (zone === "within10" || zone === "teenNoRegroup") {
      fit = 0.65;
    } else {
      fit = 0.40;
    }
    pushCandidate("CONTRAST_NEIGHBOR_HIGH", [bridge], fit);
  }

  // 18. CONTRAST_NEIGHBOR_LOW
  if (a - 1 >= b && b >= 2) {
    const bridge = makeFact("-", a - 1, b);
    let fit;
    if (tag === "SUB_OFF_BY_1_LOW") {
      fit = a - 1 === 10 || a <= 10 || getMastery(bridge.key) >= 0.65 ? 0.95 : 0.70;
    } else if (zone === "within10") {
      fit = 0.50;
    } else {
      fit = 0.35;
    }
    pushCandidate("CONTRAST_NEIGHBOR_LOW", [bridge], fit);
  }

  // Cross-operation subtraction pathways (mixed mode only)
  if (operation === "mixed") {
    // 19. TAKE_FROM_10 & 20. TAKE_FROM_10_SHORT
    if (a > 10 && ans < 10 && o >= 1 && 10 - b >= 1) {
      const c = 10 - b;
      const fitFull =
        tag === "HALF_DOUBLE_SLIP" ||
        tag === "OP_CONFUSION" ||
        tag === "STOPPED_AT_TEN" ||
        tag === "ANSWERED_REMAINDER"
          ? 0.55
          : tag === "FORGOT_ONES_RECOMBINE"
            ? 0.85
            : b >= 6
              ? 0.94
              : 0.86;
      pushCandidate(
        "TAKE_FROM_10",
        [makeFact("-", 10, b), makeFact("+", c, o)],
        fitFull,
        language === "zh" ? 0.08 : 0,
      );
      if (tag === "FORGOT_ONES_RECOMBINE") {
        pushCandidate("TAKE_FROM_10_SHORT", [makeFact("+", c, o)], 1.0, language === "zh" ? 0.08 : 0);
      }
    }

    // 21. THINK_ADDITION
    if ((zone === "within10" || zone === "teenBridge") && b >= 1 && ans >= 1 && b <= 9 && ans <= 9) {
      const f1 = makeFact("+", b, ans);
      const f2 = makeFact("+", ans, b);
      const m1 = getMastery(f1.key);
      const m2 = getMastery(f2.key);
      let bridge;
      if (m1 > m2) bridge = f1;
      else if (m2 > m1) bridge = f2;
      else bridge = makeFact("+", Math.max(b, ans), Math.min(b, ans));
      const fit = isSpecialSubTag
        ? 0.55
        : ans <= 5 || a === 10 || getMastery(bridge.key) >= 0.7
          ? 0.92
          : 0.84;
      pushCandidate("THINK_ADDITION", [bridge], fit, language === "zh" ? 0.08 : 0);
    }
  }

  return candidates;
}

export function selectStrategy(
  question,
  diagnosis,
  {
    maximum = 18,
    operation = "add",
    language = "en",
    getMastery = key => computeFactMastery(key, null),
    triedStrategies = new Set(),
    allowZeroOperands = true,
    rng = Math.random,
  } = {},
) {
  const candidates = generateCandidateStrategies(question, diagnosis, {
    maximum,
    operation,
    language,
    getMastery,
    allowZeroOperands,
  });
  if (!candidates.length) return null;

  const scored = candidates.map(candidate => {
    const sequenceKey = candidate.bridges.map(b => b.key).join("|");
    const minPrereq = Math.min(...candidate.bridges.map(bridge => getMastery(bridge.key)));
    const brevity = candidate.bridges.length === 1 ? 1.0 : 0.72;
    const recentPenalty =
      triedStrategies.has(candidate.id) || triedStrategies.has(sequenceKey) ? 0.55 : 0;
    const jitter = (rng() - 0.5) * 0.04;
    const score =
      0.45 * candidate.diagnosticFit +
      0.35 * minPrereq +
      0.12 * brevity +
      (candidate.curriculumBonus ?? 0) -
      recentPenalty +
      jitter;
    return {...candidate, score, sequenceKey};
  });

  // Deduplicate identical bridge sequences, keeping the highest-scoring candidate.
  const bestBySequence = new Map();
  for (const candidate of scored) {
    const existing = bestBySequence.get(candidate.sequenceKey);
    if (!existing || candidate.score > existing.score) {
      bestBySequence.set(candidate.sequenceKey, candidate);
    }
  }

  const ranked = [...bestBySequence.values()].sort((a, b) => b.score - a.score);
  return ranked[0] ?? null;
}

export function generatePatternCatalog({maximum = 18, operation = "add"} = {}) {
  const catalog = [];
  const bounds = {maximum, operation, allowTeenAdd: true, allowZeroOperands: false};
  const pushPattern = (id, steps) => {
    if (!Array.isArray(steps) || steps.length !== 3) return;
    const keys = new Set();
    let diffSum = 0;
    for (const step of steps) {
      if (!isValidFact(step, bounds)) return;
      if (keys.has(step.key)) return;
      keys.add(step.key);
      diffSum += structuralDifficulty(step);
    }
    catalog.push({id, steps, avgDifficulty: diffSum / steps.length});
  };

  if (operation !== "sub") {
    // 1. STEP_BOTH_UP: 1+2, 2+3, 3+4 ...
    for (let k = 1; k <= 6; k++) {
      pushPattern("STEP_BOTH_UP", [
        makeFact("+", k, k + 1),
        makeFact("+", k + 1, k + 2),
        makeFact("+", k + 2, k + 3),
      ]);
    }
    // 2. ADD_SAME_RIGHT: single-digit & teen step-up (10+1, 11+1, 12+1 ...)
    for (let a = 1; a <= 7; a++) {
      for (let c = 1; c <= 6; c++) {
        pushPattern("ADD_SAME_RIGHT", [
          makeFact("+", a, c),
          makeFact("+", a + 1, c),
          makeFact("+", a + 2, c),
        ]);
      }
    }
    if (maximum >= 18) {
      for (let a = 10; a <= 14; a++) {
        for (let c = 1; c <= 3; c++) {
          pushPattern("ADD_SAME_RIGHT", [
            makeFact("+", a, c),
            makeFact("+", a + 1, c),
            makeFact("+", a + 2, c),
          ]);
        }
      }
    }
    // 3. DOUBLES_LADDER: 1+1, 2+2, 3+3 ...
    for (let k = 1; k <= 7; k++) {
      pushPattern("DOUBLES_LADDER", [
        makeFact("+", k, k),
        makeFact("+", k + 1, k + 1),
        makeFact("+", k + 2, k + 2),
      ]);
    }
    // 4. SAME_SUM_COMPENSATION: a+b, (a+1)+(b-1), (a+2)+(b-2)
    const maxSum = Math.min(16, maximum);
    for (let sum = 6; sum <= maxSum; sum++) {
      for (let a = 1; a <= 7; a++) {
        const b = sum - a;
        if (a + 2 <= 9 && b <= 9 && b - 2 >= 1) {
          pushPattern("SAME_SUM_COMPENSATION", [
            makeFact("+", a, b),
            makeFact("+", a + 1, b - 1),
            makeFact("+", a + 2, b - 2),
          ]);
        }
      }
    }
    // 5. TEN_PLUS_LADDER: 10+k, 10+(k+1), 10+(k+2)
    if (maximum >= 18) {
      for (let k = 1; k <= 6; k++) {
        pushPattern("TEN_PLUS_LADDER", [
          makeFact("+", 10, k),
          makeFact("+", 10, k + 1),
          makeFact("+", 10, k + 2),
        ]);
      }
    }
    // 6. ADD_SKIP_STEP: a+c, (a+2)+c, (a+4)+c
    for (let a = 1; a <= 5; a++) {
      for (let c = 1; c <= 6; c++) {
        pushPattern("ADD_SKIP_STEP", [
          makeFact("+", a, c),
          makeFact("+", a + 2, c),
          makeFact("+", a + 4, c),
        ]);
      }
    }
  }

  if (operation !== "add") {
    // 7. SUB_COUNTDOWN_STEP: 9-3, 6-3, 3-3 ...
    for (let s = 2; s <= 6; s++) {
      for (let start = 3 * s; start <= maximum; start++) {
        pushPattern("SUB_COUNTDOWN_STEP", [
          makeFact("-", start, s),
          makeFact("-", start - s, s),
          makeFact("-", start - 2 * s, s),
        ]);
      }
    }
    // 8. SUB_SAME_RIGHT: a-c, (a+1)-c, (a+2)-c
    for (let c = 1; c <= 7; c++) {
      for (let a = c + 1; a + 2 <= maximum; a++) {
        pushPattern("SUB_SAME_RIGHT", [
          makeFact("-", a, c),
          makeFact("-", a + 1, c),
          makeFact("-", a + 2, c),
        ]);
      }
    }
    // 9. SUB_SAME_LEFT: a-b, a-(b+1), a-(b+2)
    for (let a = 4; a <= maximum; a++) {
      const limit = Math.min(9, a);
      for (let b = 1; b + 2 <= limit; b++) {
        pushPattern("SUB_SAME_LEFT", [
          makeFact("-", a, b),
          makeFact("-", a, b + 1),
          makeFact("-", a, b + 2),
        ]);
      }
    }
    // 10. CONSTANT_DIFF_PATTERN: a-b, (a+1)-(b+1), (a+2)-(b+2)
    for (let b = 1; b <= 7; b++) {
      for (let a = b + 2; a + 2 <= maximum; a++) {
        pushPattern("CONSTANT_DIFF_PATTERN", [
          makeFact("-", a, b),
          makeFact("-", a + 1, b + 1),
          makeFact("-", a + 2, b + 2),
        ]);
      }
    }
    // 11. HALVES_LADDER: 2k-k, (2k+2)-(k+1), (2k+4)-(k+2)
    for (let k = 2; k <= 7; k++) {
      pushPattern("HALVES_LADDER", [
        makeFact("-", 2 * k, k),
        makeFact("-", 2 * k + 2, k + 1),
        makeFact("-", 2 * k + 4, k + 2),
      ]);
    }
    // 12. TEEN_TO_TEN_LADDER: (10+k)-k, (10+k+1)-(k+1), (10+k+2)-(k+2)
    if (maximum >= 18) {
      for (let k = 1; k <= 6; k++) {
        pushPattern("TEEN_TO_TEN_LADDER", [
          makeFact("-", 10 + k, k),
          makeFact("-", 10 + k + 1, k + 1),
          makeFact("-", 10 + k + 2, k + 2),
        ]);
      }
    }
  }

  if (operation === "mixed") {
    // 13. FACT_FAMILY_TRIAD: a+b, (a+b)-b, (a+b)-a
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) {
        if (a === b || a + b > maximum) continue;
        pushPattern("FACT_FAMILY_TRIAD", [
          makeFact("+", a, b),
          makeFact("-", a + b, b),
          makeFact("-", a + b, a),
        ]);
      }
    }
  }

  return catalog;
}

export function selectPatternString({
  maximum = 18,
  operation = "add",
  playerLevel = 0.5,
  hasRecords = false,
  errorKeys = new Set(),
  developingKeys = new Set(),
  recentPatternIds = [],
  lastKey = null,
  excludeKeys = new Set(),
  rng = Math.random,
} = {}) {
  const fullCatalog = generatePatternCatalog({maximum, operation});
  let catalog = fullCatalog.filter(
    entry => !entry.steps.some(step => step.key === lastKey || excludeKeys.has(step.key)),
  );
  if (!catalog.length) {
    catalog = fullCatalog.filter(entry => entry.steps[0].key !== lastKey);
  }
  if (!catalog.length) return null;

  const byFamily = new Map();
  for (const entry of catalog) {
    let list = byFamily.get(entry.id);
    if (!list) {
      list = [];
      byFamily.set(entry.id, list);
    }
    list.push(entry);
  }

  const recentSet = new Set(recentPatternIds);
  const familyEntries = [...byFamily.entries()].map(([id, entries]) => {
    let weight = recentSet.has(id) ? 0.2 : 1.0;
    if (hasRecords) {
      const hasErrorMatch = entries.some(e => e.steps.some(s => errorKeys.has(s.key)));
      const hasDevMatch = entries.some(e => e.steps.some(s => developingKeys.has(s.key)));
      if (hasErrorMatch) weight *= 1.5;
      else if (hasDevMatch) weight *= 1.2;
    }
    return {id, entries, weight};
  });

  const chosenFamily = weightedPick(familyEntries, rng);
  if (!chosenFamily?.entries?.length) return null;

  if (!hasRecords) {
    return chosenFamily.entries[Math.floor(rng() * chosenFamily.entries.length)];
  }

  const targetDiff = clamp01(0.15 + 0.75 * playerLevel);
  const scoredInstances = chosenFamily.entries.map(entry => {
    const gaussian = Math.exp(-Math.pow(entry.avgDifficulty - targetDiff, 2) / (2 * 0.25 * 0.25));
    let weight = gaussian + 0.08;
    if (entry.steps.some(s => errorKeys.has(s.key))) weight *= 1.8;
    else if (entry.steps.some(s => developingKeys.has(s.key))) weight *= 1.3;
    return {entry, weight};
  });
  return weightedPick(scoredInstances, rng).entry;
}

const MAX_SPACED_REVIEWS = 4;
const ZERO_OPERAND_GAP = 7;

export class AdaptiveDeck {
  constructor({
    maximum = 18,
    operation = "add",
    language = "en",
    pace = "normal",
    practiceData = null,
    patternChance = 0.35,
    rng = Math.random,
  } = {}) {
    this.maximum = maximum;
    this.operation = operation;
    this.language = language;
    this.pace = pace;
    this.patternChance = patternChance;
    this.rng = rng;

    this.facts = {};
    this.pools = {};
    this.validKeys = new Set();
    this.opBag = [];
    this.last = null;
    this.lastSource = null;
    this.questionNumber = 0;
    this.lastZeroAt = 0;
    const minimumOperand = maximum <= SEEDLING_MAXIMUM ? 0 : 1;

    if (operation !== "sub") {
      const addFacts = [];
      for (let a = minimumOperand; a <= 9; a++) {
        for (let b = minimumOperand; b <= 9 && a + b <= maximum; b++) {
          const fact = makeFact("+", a, b);
          addFacts.push(fact);
          this.validKeys.add(fact.key);
        }
      }
      this.facts["+"] = addFacts;
      this.pools["+"] = [];
    }
    if (operation !== "add") {
      const subFacts = [];
      for (let a = minimumOperand; a <= maximum; a++) {
        for (let b = minimumOperand; b <= Math.min(9, a); b++) {
          const fact = makeFact("-", a, b);
          subFacts.push(fact);
          this.validKeys.add(fact.key);
        }
      }
      this.facts["-"] = subFacts;
      this.pools["-"] = [];
    }

    const rawFacts = practiceData?.facts ?? {};
    this.initialFacts = {};
    this.initialRecordedCount = 0;
    for (const [key, value] of Object.entries(rawFacts)) {
      if (value && typeof value === "object") {
        this.initialFacts[key] = structuredClone(value);
        if (this.validKeys.has(key) && (value.results > 0 || value.timedOut > 0)) {
          this.initialRecordedCount++;
        }
      }
    }

    this.sessionStats = new Map();
    this.lastShownAt = new Map();
    this.activeString = null;
    this.activePattern = null;
    this.patternCooldown = 4;
    this.recentPatternIds = [];
    this.spacedReviews = new Map();
    this.triedStrategies = new Map();
    this.prereqBoostQueue = [];
    this.pendingConfidence = false;
    this.cooldownRemaining = 0;

    this.#seedCrossSessionWeakFacts();
  }

  hasPlayerRecords() {
    return this.initialRecordedCount > 0 || this.sessionStats.size >= 8;
  }

  getPlayerSkillLevel() {
    const priorWeight = 3.0;
    let weightedSum = priorWeight * 0.5;
    let totalWeight = priorWeight;
    for (const key of this.validKeys) {
      const combined = this.#combinedStats(key);
      if (!combined || (!combined.results && !(combined.timedOut > 0))) continue;
      const fact = parseFactKey(key);
      if (!fact) continue;
      const weight = 0.5 + structuralDifficulty(fact);
      weightedSum += weight * computeFactMastery(key, combined, this.pace);
      totalWeight += weight;
    }
    return weightedSum / totalWeight;
  }

  #combinedStats(key) {
    const initial = this.initialFacts[key];
    const session = this.sessionStats.get(key);
    if (!session) return initial ?? null;
    if (!initial || (!initial.results && !(initial.timedOut > 0))) return session;

    const initAvg = averageUnassistedMs(initial);
    const initTimedCount = initAvg !== null ? Math.max(1, initial.cleanFirstTry ?? initial.results) : 0;
    const initTotalMs = initAvg !== null ? initAvg * initTimedCount : 0;
    const combinedTimedCount = initTimedCount + session.timedCount;
    const merged = {
      results: (initial.results ?? 0) + session.results,
      cleanFirstTry: (initial.cleanFirstTry ?? 0) + session.cleanFirstTry,
      cleanStreak: session.streakBroken
        ? session.cleanStreak
        : (initial.cleanStreak ?? 0) + session.cleanStreak,
      missed: (initial.missed ?? 0) + session.missed,
      wrongAttempts: (initial.wrongAttempts ?? 0) + session.wrongAttempts,
      assisted: (initial.assisted ?? 0) + session.assisted,
      timedOut: (initial.timedOut ?? 0) + session.timedOut,
      slowCount: totalSlowCount(initial) + session.slowCount,
      lastMissAt: Math.max(initial.lastMissAt ?? 0, session.lastMissAt),
      lastCleanAt: Math.max(initial.lastCleanAt ?? 0, session.lastCleanAt),
      timedCount: combinedTimedCount,
      totalMs: initTotalMs + session.totalMs,
    };
    if (Number.isInteger(initial.seen)) {
      merged.seen = initial.seen + session.seen;
      merged.ended = initial.ended ?? 0;
    }
    return merged;
  }

  #seedCrossSessionWeakFacts() {
    const candidates = [];
    for (const key of this.validKeys) {
      const stats = this.initialFacts[key];
      const {effectiveResults, effectiveMissed} = effectiveFactCounts(stats);
      if (!stats || effectiveResults <= 0) continue;
      const accuracy = (stats.cleanFirstTry ?? 0) / effectiveResults;
      const recentlyMissed =
        (stats.lastMissAt ?? 0) > 0 && (stats.lastMissAt ?? 0) >= (stats.lastCleanAt ?? 0);
      const timedOutUnrecovered = (stats.timedOut ?? 0) > 0 && (stats.cleanStreak ?? 0) === 0;
      if (recentlyMissed || timedOutUnrecovered || (effectiveResults >= 2 && accuracy < 0.7)) {
        const severity =
          (recentlyMissed || timedOutUnrecovered ? 1 : 0) +
          (1 - accuracy) +
          Math.min(0.5, effectiveMissed * 0.1);
        candidates.push({key, severity, lastMissAt: stats.lastMissAt ?? 0});
      }
    }
    candidates.sort((a, b) => b.severity - a.severity || b.lastMissAt - a.lastMissAt);
    const dues = [3, 8];
    candidates.slice(0, 2).forEach((item, index) => {
      const fact = parseFactKey(item.key);
      if (fact) {
        this.spacedReviews.set(fact.key, {
          fact,
          due: dues[index],
          stage: 1,
          reason: "cross-session",
        });
      }
    });
  }

  getMastery(key) {
    return computeFactMastery(key, this.#combinedStats(key), this.pace);
  }

  #getOrCreateSessionStats(key) {
    let stats = this.sessionStats.get(key);
    if (!stats) {
      stats = {
        seen: 0,
        results: 0,
        cleanFirstTry: 0,
        cleanStreak: 0,
        streakBroken: false,
        missed: 0,
        wrongAttempts: 0,
        assisted: 0,
        timedOut: 0,
        slowCount: 0,
        lastMissAt: 0,
        lastCleanAt: 0,
        totalMs: 0,
        timedCount: 0,
      };
      this.sessionStats.set(key, stats);
    }
    return stats;
  }

  nextOp() {
    if (this.operation === "add") return "+";
    if (this.operation === "sub") return "-";
    if (!this.opBag.length) this.opBag = shuffled(["+", "+", "-", "-"], this.rng);
    return this.opBag.pop();
  }

  refill(op) {
    const pool = this.pools[op];
    const present = new Set(pool.map(pair => pair.key));
    const missing = this.facts[op].filter(pair => !present.has(pair.key));
    const isSmall = pair =>
      pair.op === "-" ? Math.min(pair.b, pair.answer) <= 1 : Math.min(pair.a, pair.b) <= 1;
    const smallFacts = shuffled(missing.filter(isSmall), this.rng);
    const otherFacts = shuffled(missing.filter(pair => !isSmall(pair)), this.rng);
    let offset = this.rng();
    const share = missing.length ? smallFacts.length / missing.length : 0;
    while (smallFacts.length || otherFacts.length) {
      offset += share;
      if (!otherFacts.length || (smallFacts.length && offset >= 1)) {
        pool.push(smallFacts.pop());
        offset -= 1;
      } else {
        pool.push(otherFacts.pop());
      }
    }
  }

  #decrementCooldown() {
    if (this.cooldownRemaining > 0) this.cooldownRemaining--;
  }

  #scheduleSpacedReview(fact, due, stage = 1, reason = "review") {
    const normalized = makeFact(fact.op, fact.a, fact.b);
    if (reason === "fluency" && !this.validKeys.has(normalized.key) && this.spacedReviews.size >= 2) {
      return;
    }
    const existing = this.spacedReviews.get(normalized.key);
    if (existing) {
      const upgradingFromFluency = existing.reason === "fluency" && reason !== "fluency";
      if (due < existing.due || upgradingFromFluency) {
        this.spacedReviews.set(normalized.key, {
          fact: normalized,
          due: upgradingFromFluency ? Math.min(due, existing.due) : due,
          stage: Math.max(stage, existing.stage),
          reason: upgradingFromFluency ? reason : (due < existing.due ? reason : existing.reason),
        });
      }
      return;
    }
    if (this.spacedReviews.size >= MAX_SPACED_REVIEWS) {
      if (reason === "fluency") return;
      let victim = null;
      for (const entry of this.spacedReviews.values()) {
        if (entry.reason === "fluency") {
          if (!victim || entry.due > victim.due) victim = entry;
        }
      }
      if (!victim) {
        let latest = null;
        for (const entry of this.spacedReviews.values()) {
          if (!latest || entry.due > latest.due) latest = entry;
        }
        if (latest && due < latest.due) victim = latest;
        else return;
      }
      this.spacedReviews.delete(victim.fact.key);
    }
    this.spacedReviews.set(normalized.key, {fact: normalized, due, stage, reason});
  }

  #markStrategyTried(targetKey, strategyId, sequenceKey = null) {
    let set = this.triedStrategies.get(targetKey);
    if (!set) {
      set = new Set();
      this.triedStrategies.set(targetKey, set);
    }
    set.add(strategyId);
    if (sequenceKey) set.add(sequenceKey);
  }

  pickConfidenceFact() {
    const allFacts = [
      ...(this.facts["+"] ?? []),
      ...(this.facts["-"] ?? []),
    ].filter(fact => !hasZeroOperand(fact));
    const available = allFacts.filter(
      fact => fact.key !== this.last && !this.spacedReviews.has(fact.key),
    );
    const pool = available.length ? available : allFacts.filter(fact => fact.key !== this.last);
    if (!pool.length) return allFacts[0];

    const strong = pool.filter(fact => this.getMastery(fact.key) >= 0.72);
    if (strong.length) {
      const scored = strong
        .map(fact => ({fact, mastery: this.getMastery(fact.key)}))
        .sort((a, b) => b.mastery - a.mastery);
      const topMastery = scored[0].mastery;
      const topTier = scored.filter(entry => entry.mastery >= topMastery - 0.12);
      return topTier[Math.floor(this.rng() * topTier.length)].fact;
    }

    const easy = pool.filter(fact =>
      fact.op === "-"
        ? fact.b <= 1 || fact.a === fact.b || fact.a - fact.b <= 1
        : Math.min(fact.a, fact.b) <= 1,
    );
    const fallback = easy.length ? easy : pool;
    return fallback[Math.floor(this.rng() * fallback.length)];
  }

  #drawRecordAdaptive(op, number) {
    const allFacts = this.facts[op].filter(fact => this.#canDrawFact(fact, number));
    const buildBuckets = (facts) => {
      const buckets = {error: [], developing: [], unseen: [], mastered: []};
      for (const fact of facts) {
        const record = classifyFactRecord(fact.key, this.#combinedStats(fact.key), this.pace);
        buckets[record.bucket].push({fact, severity: record.severity});
      }
      return buckets;
    };

    const nonReview = allFacts.filter(
      fact => fact.key !== this.last && !this.spacedReviews.has(fact.key),
    );
    const offCooldown = nonReview.filter(
      fact => number - (this.lastShownAt.get(fact.key) ?? -999) > 4,
    );
    const pool = offCooldown.length
      ? offCooldown
      : nonReview.length
        ? nonReview
        : allFacts.filter(fact => fact.key !== this.last);
    const finalPool = pool.length ? pool : allFacts;
    const buckets = buildBuckets(finalPool);

    // Q1 warm-up for returning players: start with an achievable fact.
    if (number === 1) {
      const warmMastered = buckets.mastered.filter(e => this.getMastery(e.fact.key) >= 0.65);
      if (warmMastered.length) {
        const chosen = warmMastered[Math.floor(this.rng() * warmMastered.length)];
        return {...chosen.fact, source: "deck", difficultyBucket: "mastered", scaffoldMeta: null};
      }
      const warmUnseen = buckets.unseen
        .filter(e => this.getMastery(e.fact.key) >= 0.65)
        .sort((a, b) => structuralDifficulty(a.fact) - structuralDifficulty(b.fact));
      if (warmUnseen.length) {
        const chosen = warmUnseen[Math.floor(this.rng() * Math.min(warmUnseen.length, 6))];
        return {...chosen.fact, source: "deck", difficultyBucket: "unseen", scaffoldMeta: null};
      }
      const best = [...finalPool].sort((a, b) => this.getMastery(b.key) - this.getMastery(a.key))[0];
      const rec = classifyFactRecord(best.key, this.#combinedStats(best.key), this.pace);
      return {...best, source: "deck", difficultyBucket: rec.bucket, scaffoldMeta: null};
    }

    const playerLevel = this.getPlayerSkillLevel();
    const weights =
      playerLevel < 0.55
        ? {error: 0.30, developing: 0.25, unseen: 0.20, mastered: 0.25}
        : playerLevel < 0.80
          ? {error: 0.35, developing: 0.25, unseen: 0.25, mastered: 0.15}
          : {error: 0.35, developing: 0.20, unseen: 0.35, mastered: 0.10};

    weights.error = Math.min(weights.error, buckets.error.length * 0.12);
    weights.developing = Math.min(weights.developing, buckets.developing.length * 0.10);

    const bucketChoices = ["error", "developing", "unseen", "mastered"]
      .filter(name => buckets[name].length > 0 && weights[name] > 0)
      .map(name => ({name, weight: weights[name]}));

    let chosenBucket;
    if (bucketChoices.length) {
      chosenBucket = weightedPick(bucketChoices, this.rng).name;
    } else {
      const nonEmpty = ["error", "developing", "unseen", "mastered"].find(name => buckets[name].length > 0);
      chosenBucket = nonEmpty ?? "unseen";
    }

    const candidates = buckets[chosenBucket];
    if (!candidates?.length) {
      const fact = finalPool[Math.floor(this.rng() * finalPool.length)];
      return {...fact, source: "deck", difficultyBucket: "unseen", scaffoldMeta: null};
    }

    let chosen;
    if (chosenBucket === "error" || chosenBucket === "developing") {
      chosen = weightedPick(
        candidates.map(entry => ({...entry, weight: entry.severity})),
        this.rng,
      );
    } else if (chosenBucket === "unseen") {
      const targetDiff = clamp01(0.15 + 0.75 * playerLevel);
      chosen = weightedPick(
        candidates.map(entry => {
          const diff = structuralDifficulty(entry.fact);
          const gaussian = Math.exp(-Math.pow(diff - targetDiff, 2) / (2 * 0.25 * 0.25));
          return {...entry, weight: gaussian + 0.05};
        }),
        this.rng,
      );
    } else {
      chosen = weightedPick(
        candidates.map(entry => ({
          ...entry,
          weight: 1 + Math.min(3, (number - (this.lastShownAt.get(entry.fact.key) ?? 0)) / 10),
        })),
        this.rng,
      );
    }

    return {...chosen.fact, source: "deck", difficultyBucket: chosenBucket, scaffoldMeta: null};
  }

  #canDrawFact(fact, number) {
    return !hasZeroOperand(fact) || (
      this.maximum <= SEEDLING_MAXIMUM && number - this.lastZeroAt >= ZERO_OPERAND_GAP
    );
  }

  next(number, {wrapping = false, remainingMs = Infinity} = {}) {
    this.questionNumber = number;
    const emit = (payload) => {
      this.last = payload.key;
      this.lastSource = payload.source;
      this.lastShownAt.set(payload.key, number);
      if (hasZeroOperand(payload)) this.lastZeroAt = number;
      return payload;
    };

    // 1. Active scaffold string
    if (this.activeString) {
      if (wrapping || remainingMs < 15000) {
        this.activeString = null;
      } else {
        const step = this.activeString.steps[this.activeString.cursor];
        const isTarget = this.activeString.cursor === this.activeString.steps.length - 1;
        return emit({
          ...step,
          source: isTarget ? "scaffold-target" : "scaffold",
          scaffoldMeta: {
            strategyId: this.activeString.strategyId,
            diagnosisTag: this.activeString.diagnosisTag ?? null,
            stepIndex: this.activeString.cursor,
            totalSteps: this.activeString.steps.length,
            targetKey: this.activeString.target.key,
            solvedSteps: this.activeString.solvedSteps.map(s => ({...s})),
          },
        });
      }
    }

    // 2. Pending confidence reset
    if (this.pendingConfidence) {
      this.pendingConfidence = false;
      this.#decrementCooldown();
      if (this.patternCooldown > 0) this.patternCooldown--;
      const fact = this.pickConfidenceFact();
      return emit({...fact, source: "confidence", scaffoldMeta: null});
    }

    // 3. Active pattern mini-string (keep 3-question sequence contiguous)
    if (this.activePattern) {
      if (wrapping || remainingMs < 15000) {
        this.activePattern = null;
      } else {
        const step = this.activePattern.steps[this.activePattern.cursor];
        return emit({
          ...step,
          source: "pattern",
          patternMeta: {
            patternId: this.activePattern.patternId,
            stepIndex: this.activePattern.cursor,
            totalSteps: this.activePattern.steps.length,
            solvedSteps: this.activePattern.solvedSteps.map(s => ({...s})),
          },
          scaffoldMeta: null,
        });
      }
    }

    // 4. Due spaced review (interleave at least one non-review question between reviews)
    let dueReview = null;
    if (this.lastSource !== "spaced-review") {
      for (const entry of this.spacedReviews.values()) {
        if (entry.due <= number && entry.fact.key !== this.last && this.#canDrawFact(entry.fact, number)) {
          if (!dueReview || entry.due < dueReview.due) dueReview = entry;
        }
      }
    }
    if (dueReview) {
      this.spacedReviews.delete(dueReview.fact.key);
      this.#decrementCooldown();
      if (this.patternCooldown > 0) this.patternCooldown--;
      return emit({
        ...dueReview.fact,
        source: "spaced-review",
        reviewStage: dueReview.stage,
        reviewReason: dueReview.reason,
        scaffoldMeta: null,
      });
    }

    // 5. Prerequisite family boost
    if (this.prereqBoostQueue.length > 0) {
      const idx = this.prereqBoostQueue.findIndex(
        item => item.fact.key !== this.last && !this.spacedReviews.has(item.fact.key),
      );
      if (idx >= 0) {
        const [item] = this.prereqBoostQueue.splice(idx, 1);
        this.#decrementCooldown();
        if (this.patternCooldown > 0) this.patternCooldown--;
        return emit({...item.fact, source: "prereq-boost", scaffoldMeta: null});
      }
    }

    // 6. Normal deck draw
    const op = this.nextOp();
    this.#decrementCooldown();
    if (this.patternCooldown > 0) this.patternCooldown--;

    if (this.hasPlayerRecords()) {
      return emit(this.#drawRecordAdaptive(op, number));
    }

    const pool = this.pools[op];
    const available = candidate =>
      candidate.key !== this.last && !this.spacedReviews.has(candidate.key) && this.#canDrawFact(candidate, number);
    let index = pool.findIndex(available);
    if (index < 0) {
      this.refill(op);
      index = pool.findIndex(available);
    }
    const [pair] = pool.splice(index, 1);
    return emit({...pair, source: "deck", difficultyBucket: "random", scaffoldMeta: null});
  }

  #maybeStartPattern({wrapping, remainingMs}) {
    if (
      this.activeString ||
      this.activePattern ||
      this.pendingConfidence ||
      wrapping ||
      remainingMs < 45000 ||
      this.patternCooldown > 0 ||
      this.cooldownRemaining > 0 ||
      this.prereqBoostQueue.length > 0 ||
      this.patternChance <= 0
    ) {
      return;
    }
    const nextNumber = this.questionNumber + 1;
    for (const review of this.spacedReviews.values()) {
      if (review.due <= nextNumber && this.#canDrawFact(review.fact, nextNumber)) return;
    }
    if (this.rng() >= this.patternChance) return;

    const hasRecords = this.hasPlayerRecords();
    const errorKeys = new Set();
    const developingKeys = new Set();
    if (hasRecords) {
      for (const key of this.validKeys) {
        const rec = classifyFactRecord(key, this.#combinedStats(key), this.pace);
        if (rec.bucket === "error") errorKeys.add(key);
        else if (rec.bucket === "developing") developingKeys.add(key);
      }
    }

    const chosen = selectPatternString({
      maximum: this.maximum,
      operation: this.operation,
      playerLevel: this.getPlayerSkillLevel(),
      hasRecords,
      errorKeys,
      developingKeys,
      recentPatternIds: this.recentPatternIds,
      lastKey: this.last,
      excludeKeys: new Set(this.spacedReviews.keys()),
      rng: this.rng,
    });
    if (!chosen) return;

    this.activePattern = {
      patternId: chosen.id,
      steps: chosen.steps,
      cursor: 0,
      solvedSteps: [],
      misses: 0,
    };
    this.recentPatternIds.push(chosen.id);
    if (this.recentPatternIds.length > 4) {
      this.recentPatternIds.shift();
    }
  }

  recordOutcome(
    question,
    {
      outcome = "answered",
      firstTry = true,
      wrongAnswers = [],
      voiceMismatches = [],
      helped = false,
      responseMs = null,
      paceKey = this.pace,
      wrapping = false,
      remainingMs = Infinity,
    } = {},
  ) {
    if (!question?.key) return;
    const now = Date.now();
    const slowMs = SLOW_ANSWER_MS[paceKey] ?? SLOW_ANSWER_MS.normal ?? 6000;
    const revealed = outcome === "revealed" || outcome === "timedOut";
    void voiceMismatches;
    const confirmedWrongs = wrongAnswers
      .filter(w => typeof w === "number" || (w && typeof w === "object" && w.confirmed !== false))
      .map(w => (typeof w === "number" ? w : w.number))
      .filter(n => Number.isInteger(n));
    const isRealMiss = revealed || confirmedWrongs.length > 0;
    const primaryWrong = confirmedWrongs[0] ?? null;
    const isSlowOrHelped =
      !isRealMiss &&
      (helped || (responseMs !== null && responseMs >= slowMs));
    const isCleanPass = !isRealMiss && !isSlowOrHelped;

    // Update session stats
    const stats = this.#getOrCreateSessionStats(question.key);
    stats.seen++;
    if (outcome === "timedOut") {
      stats.timedOut++;
    } else {
      stats.results++;
    }
    stats.wrongAttempts += confirmedWrongs.length;
    if (helped) stats.assisted++;
    if (responseMs !== null && responseMs >= slowMs) stats.slowCount++;
    if (isRealMiss) {
      if (outcome !== "timedOut") stats.missed++;
      stats.cleanStreak = 0;
      stats.streakBroken = true;
      stats.lastMissAt = now;
    } else if (isCleanPass && firstTry && !helped) {
      stats.cleanFirstTry++;
      stats.cleanStreak++;
      stats.lastCleanAt = now;
    } else if (isSlowOrHelped) {
      if (firstTry && !helped) {
        stats.cleanFirstTry++;
        stats.cleanStreak++;
        stats.lastCleanAt = now;
      } else {
        stats.cleanStreak = 0;
        stats.streakBroken = true;
      }
    }
    if (Number.isFinite(responseMs) && responseMs >= 0 && firstTry && !isRealMiss) {
      stats.timedCount++;
      stats.totalMs += responseMs;
    }

    // Branch A: Active scaffold string
    if (this.activeString && question.key === this.activeString.steps[this.activeString.cursor]?.key) {
      const isTarget = this.activeString.cursor === this.activeString.steps.length - 1;
      if (!isTarget) {
        if (!isRealMiss) {
          this.activeString.solvedSteps.push(makeFact(question.op, question.a, question.b));
          this.activeString.cursor++;
          if (isSlowOrHelped) {
            this.#scheduleSpacedReview(question, this.questionNumber + 6, 1, "fluency");
          }
        } else {
          // Bridge missed / revealed: abort and protect (max depth = 1)
          const {strategyId, sequenceKey, target} = this.activeString;
          this.#markStrategyTried(target.key, strategyId, sequenceKey);
          this.#scheduleSpacedReview(target, this.questionNumber + 7, 1, "deferred-target");
          if (isValidFact(question, {maximum: this.maximum, operation: this.operation, allowTenBridge: true})) {
            this.#scheduleSpacedReview(question, this.questionNumber + 4, 1, "missed-bridge");
          }
          const family = prerequisiteFamilyFor(question);
          if (family) {
            const queuedKeys = new Set(this.prereqBoostQueue.map(item => item.fact.key));
            const familyFacts = factsForPrereqFamily(family, {
              maximum: this.maximum,
              operation: this.operation,
            }).filter(fact => fact.key !== question.key && !queuedKeys.has(fact.key));
            const unmastered = familyFacts
              .filter(fact => this.getMastery(fact.key) < 0.85)
              .sort((a, b) => this.getMastery(a.key) - this.getMastery(b.key));
            const toBoost = (unmastered.length ? unmastered : shuffled(familyFacts, this.rng)).slice(0, 2);
            for (const fact of toBoost) {
              if (this.prereqBoostQueue.length >= 4) break;
              this.prereqBoostQueue.push({fact, family});
            }
          }
          this.activeString = null;
          this.pendingConfidence = true;
          this.cooldownRemaining = 2;
        }
      } else {
        const {strategyId, sequenceKey, target} = this.activeString;
        this.activeString = null;
        this.cooldownRemaining = 2;
        if (!isRealMiss) {
          this.#scheduleSpacedReview(target, this.questionNumber + 4, 1, "post-scaffold");
        } else {
          this.#markStrategyTried(target.key, strategyId, sequenceKey);
          this.#scheduleSpacedReview(target, this.questionNumber + 6, 1, "retry-miss");
        }
      }
      return;
    }

    // Handle active pattern mini-string
    if (this.activePattern && question.key === this.activePattern.steps[this.activePattern.cursor]?.key) {
      if (!isRealMiss) {
        this.activePattern.solvedSteps.push(makeFact(question.op, question.a, question.b));
        this.activePattern.cursor++;
        if (isSlowOrHelped) {
          this.#scheduleSpacedReview(question, this.questionNumber + 6, 1, "fluency");
        }
        if (this.activePattern.cursor >= this.activePattern.steps.length) {
          this.activePattern = null;
          this.patternCooldown = 7;
        }
        return;
      }
      // Single mid-pattern miss: keep the pattern trail going and schedule a spaced review.
      const patternMisses = (this.activePattern.misses ?? 0) + 1;
      this.activePattern.misses = patternMisses;
      const hasRemainingSteps = this.activePattern.cursor < this.activePattern.steps.length - 1;
      if (hasRemainingSteps && patternMisses < 2) {
        this.activePattern.solvedSteps.push(makeFact(question.op, question.a, question.b));
        this.activePattern.cursor++;
        this.#scheduleSpacedReview(question, this.questionNumber + 4, 1, "pattern-miss");
        return;
      }
      // Final pattern step missed or repeated miss in the same pattern: end pattern and scaffold.
      this.activePattern = null;
      this.patternCooldown = 6;
    }

    // Branch B: Non-scaffold question
    if (isRealMiss) {
      if (!wrapping && remainingMs >= 30000 && this.cooldownRemaining === 0 && !hasZeroOperand(question)) {
        const diagnosis = diagnoseError(question, primaryWrong, {revealed});
        const tried = this.triedStrategies.get(question.key) ?? new Set();
        const chosen = selectStrategy(question, diagnosis, {
          maximum: this.maximum,
          operation: this.operation,
          language: this.language,
          getMastery: key => this.getMastery(key),
          triedStrategies: tried,
          allowZeroOperands: false,
          rng: this.rng,
        });
        if (chosen && chosen.bridges.length > 0) {
          const target = makeFact(question.op, question.a, question.b);
          this.activeString = {
            strategyId: chosen.id,
            diagnosisTag: diagnosis.tag,
            sequenceKey: chosen.sequenceKey ?? chosen.bridges.map(b => b.key).join("|"),
            target,
            steps: [...chosen.bridges, target],
            cursor: 0,
            solvedSteps: [],
          };
          return;
        }
      }
      this.#scheduleSpacedReview(question, this.questionNumber + 4, 1, "retry");
      return;
    }
    if (isSlowOrHelped) {
      this.#scheduleSpacedReview(question, this.questionNumber + 4, 1, "fluency");
      return;
    }
    if (isCleanPass && question.source === "spaced-review") {
      if (question.reviewStage === 1) {
        this.#scheduleSpacedReview(question, this.questionNumber + 8, 2, "retention");
        return;
      }
      if (question.reviewStage >= 2) {
        this.triedStrategies.delete(question.key);
      }
    }
    if (isCleanPass) {
      this.#maybeStartPattern({wrapping, remainingMs});
    }
  }
}
