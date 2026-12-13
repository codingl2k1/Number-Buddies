// Quick Answer Bonus scoring (ASR-only, pace-aware, Just Dance–style post-answer rewards).

export const QUICK_BONUS_WINDOWS = {
  relaxed: {lightning: 2500, quick: 5000},
  normal: {lightning: 1800, quick: 3800},
  fast: {lightning: 1300, quick: 2600},
};

export function getQuickBonusWindow(paceKey = "normal") {
  return QUICK_BONUS_WINDOWS[paceKey] ?? QUICK_BONUS_WINDOWS.normal;
}

export function evaluateQuickBonus({usedAsr = false, firstTry = false, responseMs = Infinity, paceKey = "normal"} = {}) {
  const baseStars = firstTry ? 2 : 1;
  if (!usedAsr || !firstTry || !Number.isFinite(responseMs)) {
    return {tier: "none", bonusStars: 0, baseStars, totalStars: baseStars, responseMs: null};
  }
  const effectiveMs = Math.max(0, responseMs);
  const window = getQuickBonusWindow(paceKey);
  if (effectiveMs <= window.lightning) {
    return {tier: "lightning", bonusStars: 2, baseStars, totalStars: baseStars + 2, responseMs: effectiveMs};
  }
  if (effectiveMs <= window.quick) {
    return {tier: "quick", bonusStars: 1, baseStars, totalStars: baseStars + 1, responseMs: effectiveMs};
  }
  return {tier: "none", bonusStars: 0, baseStars, totalStars: baseStars, responseMs: effectiveMs};
}

export function formatResponseSeconds(responseMs) {
  if (!Number.isFinite(responseMs)) return "";
  const clamped = Math.max(0, responseMs);
  if (clamped < 100) return "0.1s";
  return `${(Math.round(clamped / 100) / 10).toFixed(1)}s`;
}
