export const RECENT_ATTEMPT_LIMIT = 300;
export const RECENT_QUESTION_LIMIT = 300;
export const SLOW_ANSWER_MS = {relaxed: 8000, normal: 6000, fast: 4000};
export const PRACTICE_VERSION = 2;

export function mergeRecentQuestions(history, questions) {
  for (const language of ["en", "zh"]) {
    const incoming = questions.filter(question => question.language === language);
    if (!incoming.length) continue;
    const byId = new Map(history[language].map(question => [question.id, question]));
    for (const question of incoming) {
      if (!byId.has(question.id)) byId.set(question.id, question);
    }
    history[language] = [...byId.values()]
      .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .slice(-RECENT_QUESTION_LIMIT);
  }
}

export function emptyPractice(revision = 0) {
  return {
    version: PRACTICE_VERSION, revision, facts: {}, recentAttempts: [],
    recentQuestions: {en: [], zh: []},
  };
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
    this.id = context.roundId && Number.isSafeInteger(context.question)
      ? `${context.roundId}:${context.question}`
      : crypto.getRandomValues(new Uint32Array(4)).join("-");
    this.clocks = {keyboard: new AnswerClock(now), voice: new AnswerClock(now)};
    this.attempts = 0;
    this.wrongAttempts = 0;
    this.closed = false;
    this.hint = null;
    this.replays = 0;
    this.input = null;
    this.firstCorrect = null;
    this.responseMs = null;
    this.voiceRetry = false;
    this.voiceFallback = false;
  }

  noteVoiceRetry() {
    this.input = "voice";
    this.voiceRetry = true;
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
        !saved.facts || !Array.isArray(saved.recentAttempts) ||
        !Array.isArray(saved.recentQuestions?.en) || !Array.isArray(saved.recentQuestions?.zh)) return null;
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

  completeQuestion(question, data, outcome, at) {
    const {language} = question.context;
    if (!Object.hasOwn(data.recentQuestions, language)) return [];
    if (outcome === "ended" && !question.attempts && !question.hint && !question.input) return [];
    const entry = {
      ...question.context,
      id: question.id,
      factKey: question.key,
      at,
      input: question.input,
      firstCorrect: question.firstCorrect,
      answerCount: question.attempts,
      wrongAnswerCount: question.wrongAttempts,
      helped: Boolean(question.hint) || outcome === "revealed" || outcome === "timedOut",
      responseMs: question.responseMs,
      voiceFallback: question.input === "voice" ? question.voiceFallback : null,
      outcome,
    };
    mergeRecentQuestions(data.recentQuestions, [entry]);
    return [structuredClone(entry)];
  }

  answer(question, {number, correct, input, sample, confirmed = false, at = Date.now()}) {
    if (!Number.isInteger(number)) return;
    const data = this.load(question.playerId);
    if (question.closed || !data || question.revision !== data.revision) return;
    const fact = this.factFor(question, data, at);
    const firstTry = question.attempts === 0;
    const {activeMs, duringPrompt, hint, replays} = sample;
    const confirmedAnswer = input === "keyboard" || correct || confirmed;
    if (firstTry) {
      question.firstCorrect = correct;
      // A retry after an unrecognized recording can include recognition delays.
      if (!question.voiceRetry && Number.isFinite(activeMs) && activeMs >= 0) {
        question.responseMs = duringPrompt ? 0 : activeMs;
      }
    }
    if (input === "keyboard" && question.voiceRetry) question.voiceFallback = true;
    if (input === "voice") question.input = "voice";
    else question.input ??= "keyboard";
    question.voiceRetry = input === "voice" && !confirmedAnswer;
    question.hint ??= hint;
    if (firstTry) fact.results++;
    if (!correct) {
      question.wrongAttempts++;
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
      number, correct, confirmed: confirmedAnswer, input, activeMs, duringPrompt, hint, replays,
    };
    data.recentAttempts.push(attempt);
    if (data.recentAttempts.length > RECENT_ATTEMPT_LIMIT) {
      data.recentAttempts.splice(0, data.recentAttempts.length - RECENT_ATTEMPT_LIMIT);
    }
    const appendQuestions = correct ? this.completeQuestion(question, data, "answered", at) : [];
    this.onChange?.(question.playerId, {
      op: "record",
      basePracticeRevision: data.revision,
      facts: {[question.key]: structuredClone(fact)},
      appendAttempts: [structuredClone(attempt)],
      appendQuestions,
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
    const appendQuestions = this.completeQuestion(question, data, outcome, at);
    this.onChange?.(question.playerId, {
      op: "record",
      basePracticeRevision: data.revision,
      facts: {[question.key]: structuredClone(fact)},
      appendAttempts: [],
      appendQuestions,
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

function latestRecordedAnswers(attempts, language) {
  const latest = new Map();
  for (const attempt of attempts) {
    if (attempt?.language !== language || typeof attempt.roundId !== "string" || !attempt.roundId ||
        !Number.isSafeInteger(attempt.question) || !Number.isSafeInteger(attempt.try) || attempt.try < 1 ||
        typeof attempt.correct !== "boolean" || !["voice", "keyboard"].includes(attempt.input)) continue;
    const id = `${attempt.roundId}:${attempt.question}`;
    const previous = latest.get(id);
    if (!previous || attempt.try >= previous.try) latest.set(id, attempt);
  }
  return latest;
}

function recordedAnswerCounts(question, latest) {
  if (Number.isSafeInteger(question.answerCount) && Number.isSafeInteger(question.wrongAnswerCount) &&
      question.wrongAnswerCount >= 0 && question.answerCount >= question.wrongAnswerCount) {
    return {answerCount: question.answerCount, wrongAnswerCount: question.wrongAnswerCount,
      incomplete: question.answerCountsIncomplete === true};
  }

  // Older question summaries stored only the first result. A recorded attempt's
  // index also tells us how many answers preceded it, since a correct answer ends the question.
  const last = latest.get(question.id);
  const attempt = last?.factKey === question.factKey ? last : null;
  const wrongAnswerCount = Math.max(Number(question.firstCorrect === false),
    attempt ? attempt.try - Number(attempt.correct) : 0);
  const correctAnswers = Math.max(Number(question.firstCorrect === true || question.outcome === "answered"),
    Number(attempt?.correct === true));
  const answerCount = wrongAnswerCount + correctAnswers;
  const incomplete = attempt ? answerCount !== attempt.try :
    question.firstCorrect !== true && (question.input != null || answerCount > 0);
  return {answerCount, wrongAnswerCount, incomplete};
}

export function practiceReview(data, language, input = "all", sort = "wrong") {
  const history = data?.recentQuestions?.[language] ?? [];
  const questions = input === "all" ? history : history.filter(question => question.input === input);
  const latest = latestRecordedAnswers(data?.recentAttempts ?? [], language);
  const facts = new Map();
  let answerCount = 0;
  let wrongAnswerCount = 0;
  let incompleteQuestions = 0;
  let voiceQuestions = 0;
  let voiceFallbacks = 0;
  for (const question of questions) {
    let fact = facts.get(question.factKey);
    if (!fact) {
      fact = {key: question.factKey, appearances: 0, answerCount: 0, wrongAnswerCount: 0,
        incompleteQuestions: 0, helped: 0, helpResults: 0,
        times: [], slow: 0, lastActivityAt: 0};
      facts.set(question.factKey, fact);
    }
    fact.appearances++;
    const answers = recordedAnswerCounts(question, latest);
    fact.answerCount += answers.answerCount;
    fact.wrongAnswerCount += answers.wrongAnswerCount;
    answerCount += answers.answerCount;
    wrongAnswerCount += answers.wrongAnswerCount;
    if (answers.incomplete) {
      fact.incompleteQuestions++;
      incompleteQuestions++;
    }
    if (typeof question.helped === "boolean") {
      fact.helpResults++;
      if (question.helped) fact.helped++;
    }
    if (Number.isFinite(question.responseMs) && question.responseMs >= 0) {
      fact.times.push(question.responseMs);
      if (question.responseMs >= SLOW_ANSWER_MS[question.pace]) fact.slow++;
    }
    fact.lastActivityAt = Math.max(fact.lastActivityAt, question.at);
    if (question.input === "voice" && typeof question.voiceFallback === "boolean") {
      voiceQuestions++;
      if (question.voiceFallback) voiceFallbacks++;
    }
  }
  const rows = [...facts.values()].flatMap(({times, ...fact}) => {
    if (!fact.wrongAnswerCount && !fact.helped && !fact.slow) return [];
    times.sort((a, b) => a - b);
    const middle = Math.floor(times.length / 2);
    const medianMs = times.length === 0 ? null : (times[middle] + times[Math.floor((times.length - 1) / 2)]) / 2;
    return [{
      ...fact,
      wrongRate: fact.answerCount ? fact.wrongAnswerCount / fact.answerCount : null,
      helpRate: fact.helpResults ? fact.helped / fact.helpResults : null,
      timed: times.length,
      medianMs,
    }];
  });
  const [metric, samples] = {wrong: ["wrongRate", "answerCount"], helped: ["helpRate", "helpResults"],
    time: ["medianMs", "timed"]}[sort] ?? ["wrongRate", "answerCount"];
  const reliable = row => row[samples] >= 5 && row[metric] > 0;
  rows.sort((a, b) => Number(reliable(b)) - Number(reliable(a)) || (b[metric] ?? -1) - (a[metric] ?? -1) ||
    (b.wrongRate ?? -1) - (a.wrongRate ?? -1) || (b.helpRate ?? -1) - (a.helpRate ?? -1) ||
    b.helped - a.helped || b.wrongAnswerCount - a.wrongAnswerCount || (b.medianMs ?? -1) - (a.medianMs ?? -1) ||
    b.answerCount - a.answerCount ||
    b.lastActivityAt - a.lastActivityAt);
  return {rows, count: questions.length, historyCount: history.length, answerCount, wrongAnswerCount,
    incompleteQuestions, voiceQuestions, voiceFallbacks};
}
