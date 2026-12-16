export const RECENT_ATTEMPT_LIMIT = 300;
export const SLOW_ANSWER_MS = {relaxed: 8000, normal: 6000, fast: 4000};
export const PRACTICE_VERSION = 1;

export function emptyPractice(revision = 0) {
  return {version: PRACTICE_VERSION, revision, facts: {}, recentAttempts: []};
}

function emptyTiming() {
  return {count: 0, totalMs: 0, slow: 0, slowMs: 0, unassisted: 0, unassistedMs: 0};
}

function emptyFact() {
  return {
    seen: 0, results: 0, missed: 0, wrongAttempts: 0, revealed: 0, timedOut: 0, ended: 0,
    firstTryCorrect: 0, corrected: 0, assisted: 0, cleanFirstTry: 0, cleanStreak: 0,
    lastSeenAt: 0, lastMissAt: 0, lastCleanAt: 0,
    timing: {keyboard: {}, voice: {}},
  };
}

class AnswerClock {
  constructor(now) {
    this.startedAt = now;
    this.elapsed = 0;
    this.pauses = new Set();
  }

  read(now) {
    return this.elapsed + (this.pauses.size ? 0 : Math.max(0, now - this.startedAt));
  }

  pause(reason, paused, now) {
    if (this.pauses.has(reason) === paused) return;
    this.elapsed = this.read(now);
    if (paused) this.pauses.add(reason);
    else this.pauses.delete(reason);
    this.startedAt = now;
  }
}

class PracticeQuestion {
  constructor(playerId, revision, key, context, now) {
    this.playerId = playerId;
    this.revision = revision;
    this.key = key;
    this.context = context;
    this.clocks = {keyboard: new AnswerClock(now), voice: new AnswerClock(now)};
    this.attempts = 0;
    this.closed = false;
    this.hint = null;
    this.replays = 0;
  }

  pause(reason, paused, now = performance.now()) {
    this.clocks.keyboard.pause(reason, paused, now);
    this.clocks.voice.pause(reason, paused, now);
  }

  sample(input, now = performance.now()) {
    const clock = this.clocks[input];
    return {
      activeMs: Math.round(clock.read(now)),
      duringPrompt: clock.pauses.has("prompt"),
      hint: this.hint,
      replays: this.replays,
    };
  }
}

export class PracticeStore {
  constructor({onChange = null} = {}) {
    this.onChange = onChange;
    this.records = new Map();
  }

  setData(playerId, rawData) {
    if (!rawData || typeof rawData !== "object") {
      this.records.set(playerId, emptyPractice());
      return;
    }
    this.records.set(playerId, structuredClone(rawData));
  }

  getRaw(playerId) {
    return this.records.get(playerId) ?? null;
  }

  deletePlayer(playerId) {
    this.records.delete(playerId);
  }

  load(playerId) {
    if (!this.records.has(playerId)) {
      this.records.set(playerId, emptyPractice());
    }
    const saved = this.records.get(playerId);
    if (saved.version !== PRACTICE_VERSION || !Number.isSafeInteger(saved.revision) ||
        !saved.facts || !Array.isArray(saved.recentAttempts)) return null;
    return saved;
  }

  begin(playerId, key, context, now = performance.now()) {
    return new PracticeQuestion(playerId, this.load(playerId)?.revision, key, context, now);
  }

  factFor(question, data, at) {
    const fact = data.facts[question.key] ??= emptyFact();
    if (question.attempts === 0) {
      fact.seen++;
      fact.lastSeenAt = Math.max(fact.lastSeenAt, question.context.shownAt ?? at);
    }
    return fact;
  }

  answer(question, {number, correct, input, sample, at = Date.now()}) {
    const data = this.load(question.playerId);
    if (question.closed || !data || question.revision !== data.revision) return;
    const fact = this.factFor(question, data, at);
    const firstTry = question.attempts === 0;
    const {activeMs, duringPrompt, hint, replays} = sample;
    if (firstTry) fact.results++;
    if (!correct) {
      fact.wrongAttempts++;
      if (firstTry) {
        fact.missed++;
        fact.lastMissAt = at;
        fact.cleanStreak = 0;
      }
    } else {
      question.closed = true;
      if (hint) fact.assisted++;
      if (firstTry) {
        fact.firstTryCorrect++;
        if (hint) fact.cleanStreak = 0;
        else {
          fact.cleanFirstTry++;
          fact.cleanStreak++;
          fact.lastCleanAt = at;
        }
        if (activeMs !== null && !duringPrompt) {
          const {pace} = question.context;
          const timing = fact.timing[input][pace] ??= emptyTiming();
          timing.count++;
          timing.totalMs += activeMs;
          if (activeMs >= SLOW_ANSWER_MS[pace]) {
            timing.slow++;
            timing.slowMs += activeMs;
          }
          if (!hint) {
            timing.unassisted++;
            timing.unassistedMs += activeMs;
          }
        }
      } else fact.corrected++;
    }
    const attempt = {
      ...question.context, factKey: question.key, at, try: ++question.attempts,
      number, correct, input, activeMs, duringPrompt, hint, replays,
    };
    data.recentAttempts.push(attempt);
    if (data.recentAttempts.length > RECENT_ATTEMPT_LIMIT) {
      data.recentAttempts.splice(0, data.recentAttempts.length - RECENT_ATTEMPT_LIMIT);
    }
    this.onChange?.(question.playerId, {
      op: "record",
      basePracticeRevision: data.revision,
      facts: {[question.key]: structuredClone(fact)},
      appendAttempts: [structuredClone(attempt)],
    });
  }

  finish(question, outcome, at = Date.now()) {
    if (question.closed) return;
    question.closed = true;
    const data = this.load(question.playerId);
    if (!data || question.revision !== data.revision) return;
    const fact = this.factFor(question, data, at);
    fact[outcome]++;
    if (outcome === "revealed") {
      if (question.attempts === 0) {
        fact.results++;
        fact.missed++;
        fact.lastMissAt = at;
      }
      fact.cleanStreak = 0;
    }
    this.onChange?.(question.playerId, {
      op: "record",
      basePracticeRevision: data.revision,
      facts: {[question.key]: structuredClone(fact)},
      appendAttempts: [],
    });
  }

  clear(playerId, {emit = true} = {}) {
    const data = this.load(playerId);
    if (!data) return null;
    const previousRevision = data.revision;
    const cleared = emptyPractice(previousRevision + 1);
    this.records.set(playerId, cleared);
    if (emit) this.onChange?.(playerId, {op: "clear", basePracticeRevision: previousRevision});
    return {previousRevision, revision: cleared.revision};
  }
}

export function practiceRanks(data, input = "all") {
  const modes = input === "all" ? ["keyboard", "voice"] : [input];
  return Object.entries(data?.facts ?? {}).flatMap(([key, fact]) => {
    const timings = modes.flatMap(mode => Object.values(fact.timing[mode]));
    const slow = timings.reduce((total, timing) => total + timing.slow, 0);
    if (fact.missed === 0 && slow === 0) return [];
    const slowMs = timings.reduce((total, timing) => total + timing.slowMs, 0);
    return [{
      key, missed: fact.missed, results: fact.results, revealed: fact.revealed,
      slow, averageMs: slow ? slowMs / slow : null,
      lastActivityAt: fact.missed ? fact.lastMissAt : fact.lastSeenAt,
    }];
  }).sort((a, b) => b.missed - a.missed || b.slow - a.slow ||
    (b.averageMs ?? 0) - (a.averageMs ?? 0) || b.lastActivityAt - a.lastActivityAt);
}
