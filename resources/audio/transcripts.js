const FALLBACK_CONFIG = {
  zh: {
    joinWords: true,
    digits: false,
    fillers: ["呃", "嗯", "哦", "啊", "噢"],
    prefixes: ["答案是", "等於", "等于", "是"],
    numbers: Object.fromEntries(
      ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八"]
        .map((word, index) => [String(index), {canonical: [word]}]),
    ),
    commands: {},
  },
  en: {
    joinWords: false,
    digits: true,
    fillers: ["um", "uh", "er", "ah"],
    prefixes: ["the answer is", "it is", "it's", "equals"],
    numbers: Object.fromEntries(
      ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen"]
        .map((word, index) => [String(index), {canonical: [word]}]),
    ),
    commands: {},
  },
};

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

export function normalizeSpeech(transcript) {
  if (typeof transcript !== "string") return "";
  return transcript
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[’‘]/gu, "'")
    .replace(/[.!?,;:。！？、，；…]+$/u, "")
    .trimEnd();
}

function compactSpeech(transcript, joinWords) {
  const separator = joinWords ? "" : " ";
  return normalizeSpeech(transcript)
    .replace(/[.!?,;:。！？、，；…]+/gu, separator)
    .replace(/\s+/gu, separator)
    .trim();
}

function buildFillerPattern(fillers, joinWords) {
  const tokens = (fillers ?? []).map(token => compactSpeech(token, joinWords)).filter(Boolean);
  if (!tokens.length) return null;
  const sorted = [...new Set(tokens)].sort((a, b) => b.length - a.length);
  if (joinWords) {
    return new RegExp(`^(?:${sorted.map(escapeRegex).join("|")})+`, "u");
  }
  const parts = sorted.map(token => (/\s/u.test(token) ? escapeRegex(token) : `${escapeRegex(token)}+`));
  return new RegExp(`^(?:(?:${parts.join("|")})\\s+)+`, "u");
}

function buildPrefixPattern(prefixes, joinWords) {
  const tokens = (prefixes ?? []).map(token => compactSpeech(token, joinWords)).filter(Boolean);
  if (!tokens.length) return null;
  const sorted = [...new Set(tokens)].sort((a, b) => b.length - a.length);
  const body = sorted.map(escapeRegex).join("|");
  return new RegExp(joinWords ? `^(?:${body})` : `^(?:${body})\\s+`, "u");
}

export function validateTranscriptConfig(config) {
  const issues = [];
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    return ["Transcript config must be an object keyed by language code."];
  }
  for (const [language, spec] of Object.entries(config)) {
    if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
      issues.push(`${language}: language config must be an object.`);
      continue;
    }
    const joinWords = Boolean(spec.joinWords);
    const directOwners = new Map();
    const ambiguousOwners = new Map();
    const commandOwners = new Map();

    if (!spec.numbers || typeof spec.numbers !== "object") {
      issues.push(`${language}: missing numbers table.`);
    } else {
      for (const [key, entry] of Object.entries(spec.numbers)) {
        if (!/^\d+$/u.test(key)) {
          issues.push(`${language}: number key "${key}" must be a non-negative integer.`);
          continue;
        }
        const value = Number(key);
        const canonical = Array.isArray(entry?.canonical) ? entry.canonical : [];
        if (!canonical.length) {
          issues.push(`${language}: number ${value} must define at least one canonical form.`);
        }
        for (const [bucket, list] of [
          ["canonical", canonical],
          ["aliases", Array.isArray(entry?.aliases) ? entry.aliases : []],
        ]) {
          for (const raw of list) {
            const phrase = compactSpeech(raw, joinWords);
            if (!phrase) {
              issues.push(`${language}: number ${value} has an empty ${bucket} phrase.`);
              continue;
            }
            if (directOwners.has(phrase) && directOwners.get(phrase) !== value) {
              issues.push(`${language}: phrase "${phrase}" is mapped to both ${directOwners.get(phrase)} and ${value}.`);
            }
            directOwners.set(phrase, value);
          }
        }
        for (const raw of Array.isArray(entry?.ambiguous) ? entry.ambiguous : []) {
          const phrase = compactSpeech(raw, joinWords);
          if (!phrase) {
            issues.push(`${language}: number ${value} has an empty ambiguous phrase.`);
            continue;
          }
          if (!ambiguousOwners.has(phrase)) ambiguousOwners.set(phrase, new Set());
          ambiguousOwners.get(phrase).add(value);
        }
      }
    }

    for (const [phrase, values] of ambiguousOwners) {
      if (directOwners.has(phrase)) {
        issues.push(`${language}: phrase "${phrase}" appears in both direct (${directOwners.get(phrase)}) and ambiguous (${[...values].join(", ")}).`);
      }
    }

    for (const [command, phrases] of Object.entries(spec.commands ?? {})) {
      if (!Array.isArray(phrases)) {
        issues.push(`${language}: command "${command}" must map to an array of phrases.`);
        continue;
      }
      for (const raw of phrases) {
        const phrase = compactSpeech(raw, joinWords);
        if (!phrase) {
          issues.push(`${language}: command "${command}" has an empty phrase.`);
          continue;
        }
        if (commandOwners.has(phrase) && commandOwners.get(phrase) !== command) {
          issues.push(`${language}: command phrase "${phrase}" is mapped to both "${commandOwners.get(phrase)}" and "${command}".`);
        }
        commandOwners.set(phrase, command);
      }
    }
  }
  return issues;
}

function compileLanguage(spec) {
  const joinWords = Boolean(spec.joinWords);
  const digits = Boolean(spec.digits);
  const fillerPattern = buildFillerPattern(spec.fillers, joinWords);
  const prefixPattern = buildPrefixPattern(spec.prefixes, joinWords);
  const repeatPattern = joinWords ? /^(.+?)\1{1,2}$/u : /^(.+?)(?: \1){1,2}$/u;

  const validNumbers = new Set();
  const displayWords = new Map();
  const canonical = new Map();
  const direct = new Map();
  const ambiguous = new Map();
  const commands = new Map();

  for (const [key, entry] of Object.entries(spec.numbers ?? {})) {
    if (!/^\d+$/u.test(key)) continue;
    const value = Number(key);
    validNumbers.add(value);
    const canonicalList = Array.isArray(entry?.canonical) ? entry.canonical : [];
    if (canonicalList[0]) displayWords.set(value, canonicalList[0]);
    for (const raw of canonicalList) {
      const phrase = compactSpeech(raw, joinWords);
      if (!phrase) continue;
      canonical.set(phrase, value);
      direct.set(phrase, value);
    }
    for (const raw of Array.isArray(entry?.aliases) ? entry.aliases : []) {
      const phrase = compactSpeech(raw, joinWords);
      if (phrase) direct.set(phrase, value);
    }
    for (const raw of Array.isArray(entry?.ambiguous) ? entry.ambiguous : []) {
      const phrase = compactSpeech(raw, joinWords);
      if (!phrase) continue;
      if (!ambiguous.has(phrase)) ambiguous.set(phrase, new Set());
      ambiguous.get(phrase).add(value);
    }
  }
  for (const phrase of direct.keys()) ambiguous.delete(phrase);

  for (const [command, phrases] of Object.entries(spec.commands ?? {})) {
    if (!Array.isArray(phrases)) continue;
    for (const raw of phrases) {
      const phrase = compactSpeech(raw, joinWords);
      if (phrase) commands.set(phrase, command);
    }
  }

  return {
    joinWords,
    digits,
    fillerPattern,
    prefixPattern,
    repeatPattern,
    validNumbers,
    displayWords,
    canonical,
    direct,
    ambiguous,
    commands,
  };
}

export function createSpeechParser(config) {
  const merged = {...FALLBACK_CONFIG, ...(config && typeof config === "object" ? config : {})};
  const languages = new Map(
    Object.entries(merged)
      .filter(([, spec]) => spec && typeof spec === "object" && !Array.isArray(spec))
      .map(([language, spec]) => [language, compileLanguage(spec)]),
  );

  function stripLead(compact, rule) {
    let answer = compact;
    if (rule.fillerPattern) answer = answer.replace(rule.fillerPattern, "");
    if (rule.prefixPattern) answer = answer.replace(rule.prefixPattern, "");
    return answer;
  }

  function parseCommand(transcript, language) {
    const rule = languages.get(language);
    if (!rule) return undefined;
    return rule.commands.get(compactSpeech(transcript, rule.joinWords));
  }

  function parseAnswer(transcript, language, {expected = null} = {}) {
    const rule = languages.get(language);
    if (!rule) return null;
    const compact = compactSpeech(transcript, rule.joinWords);
    if (!compact) return null;
    const answer = stripLead(compact, rule);

    if (rule.digits && /^\d+$/u.test(answer)) {
      const value = Number(answer);
      if (rule.validNumbers.has(value)) return value;
    }

    const direct = rule.direct.get(answer);
    if (direct !== undefined) return direct;

    // Accept 2–3× repetitions of a canonical number (e.g. "五五", "five five") without matching aliases like "爸爸".
    const repeat = answer.match(rule.repeatPattern);
    if (repeat) {
      const repeated = rule.canonical.get(repeat[1]);
      if (repeated !== undefined) return repeated;
    }

    // Accept filler/conversational homophones (e.g. "啊" → 2, "爸" → 8) only when they match the expected answer.
    if (expected !== null) {
      const candidates = rule.ambiguous.get(answer) ?? rule.ambiguous.get(compact);
      if (candidates?.has(expected)) return expected;
    }

    return null;
  }

  function numberWord(number, language) {
    return languages.get(language)?.displayWords.get(number) ?? String(number);
  }

  return {
    languages: [...languages.keys()],
    parseAnswer,
    parseCommand,
    numberWord,
  };
}

export async function loadSpeechParser(url = "./resources/audio/transcripts.json") {
  const config = await fetch(url, {cache: "no-store"})
    .then(response => (response.ok ? response.json() : null))
    .catch(() => null);
  if (config) {
    for (const issue of validateTranscriptConfig(config)) {
      console.warn(`[speech] ${issue}`);
    }
  }
  return createSpeechParser(config);
}
