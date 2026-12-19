const FALLBACK_WORDS = {
  zh: ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen"],
};

const MAX_CACHE_ENTRIES = 128;

function spokenNumber(value, language, numberWord) {
  if (typeof numberWord === "function") return numberWord(value, language);
  return FALLBACK_WORDS[language]?.[value] ?? String(value);
}

export function formatQuestionSpeech(pair, language = "zh", numberWord = null) {
  const left = spokenNumber(pair.a, language, numberWord);
  const right = spokenNumber(pair.b, language, numberWord);
  if (language === "zh") {
    const op = pair.op === "-" ? "减" : "加";
    // Pause briefly before "等于几" for clear young-learner pacing and keep a calm falling cadence.
    return `${left}${op}${right}，等于几。`;
  }
  const op = pair.op === "-" ? "minus" : "plus";
  return `What is ${left} ${op} ${right}?`;
}

export function sampleBroadcastQuestion() {
  return {a: 3, b: 5, op: "+"};
}

function pickBrowserVoice(language) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const targetPrefix = language === "zh" ? "zh" : "en";
  const preferredNames = language === "zh"
    ? ["tingting", "ting-ting", "meijia", "sinji", "xiaoxiao", "xiaoyi", "yu-shu", "lili"]
    : ["samantha", "ava", "allison", "susan", "karen", "victoria", "aria", "jenny"];
  const matching = voices.filter(voice => voice.lang?.toLowerCase().startsWith(targetPrefix));
  if (!matching.length) return null;
  for (const preferred of preferredNames) {
    const found = matching.find(voice => voice.name.toLowerCase().includes(preferred));
    if (found) return found;
  }
  return matching.find(voice => voice.localService) ?? matching[0];
}

function speakWithBrowserSynthesis(text, language, signal, onStart = null) {
  if (signal?.aborted || typeof window === "undefined"
      || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    return Promise.resolve(false);
  }
  return new Promise(resolve => {
    let settled = false;
    const finish = played => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      signal?.removeEventListener("abort", onAbort);
      resolve(played);
    };
    const onAbort = () => {
      try { window.speechSynthesis.cancel(); } catch { /* Ignore cancel errors. */ }
      finish(false);
    };
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "zh" ? "zh-CN" : "en-US";
    const voice = pickBrowserVoice(language);
    if (voice) utterance.voice = voice;
    utterance.rate = language === "zh" ? 0.94 : 0.92;
    utterance.pitch = 1.02;
    utterance.volume = 0.85;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    signal?.addEventListener("abort", onAbort, {once: true});
    // Guard against browsers where SpeechSynthesisUtterance onend never fires.
    const guard = setTimeout(() => finish(true), 8000);
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

function canUseMediaElement() {
  return typeof Audio === "function" && typeof Blob === "function" && typeof URL?.createObjectURL === "function";
}

export class QuestionBroadcaster {
  constructor() {
    this.decodedCache = new Map();
    this.rawCache = new Map();
    this.blobUrlCache = new Map();
    this.player = null;
    this.activeElement = null;
    // Balanced below full scale so speech is clear over BGM without saturating MacBook AEC.
    this.volume = 0.82;
  }

  cacheKey(language, text) {
    return `${language}:${text}`;
  }

  remember(map, key, value, onEvict = null) {
    if (map.has(key)) map.delete(key);
    map.set(key, value);
    while (map.size > MAX_CACHE_ENTRIES) {
      const oldestKey = map.keys().next().value;
      const oldestVal = map.get(oldestKey);
      map.delete(oldestKey);
      onEvict?.(oldestVal);
    }
  }

  async checkStatus(language = "zh", {signal = null} = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort, {once: true});
    try {
      const params = new URLSearchParams({language});
      const response = await fetch(`/tts/status?${params}`, {signal: controller.signal, cache: "no-store"});
      if (!response.ok) return "unavailable";
      const {status} = await response.json();
      return ["loading", "ready", "unavailable"].includes(status) ? status : "unavailable";
    } catch {
      return "unavailable";
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
    }
  }

  async fetchAudio(text, language, {signal = null} = {}) {
    const key = this.cacheKey(language, text);
    const cachedUrl = this.blobUrlCache.get(key);
    if (cachedUrl) {
      this.remember(this.blobUrlCache, key, cachedUrl);
      return {blobUrl: cachedUrl, decoded: null, wavBuffer: null};
    }
    const cachedDecoded = this.decodedCache.get(key);
    if (cachedDecoded) {
      this.remember(this.decodedCache, key, cachedDecoded);
      return {blobUrl: null, decoded: cachedDecoded, wavBuffer: null};
    }
    const cachedRaw = this.rawCache.get(key);
    if (cachedRaw) {
      this.remember(this.rawCache, key, cachedRaw);
      return {blobUrl: null, decoded: null, wavBuffer: cachedRaw};
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort, {once: true});
    try {
      const params = new URLSearchParams({language, text});
      const response = await fetch(`/tts/speak?${params}`, {signal: controller.signal, cache: "no-store"});
      if (!response.ok) return null;
      const wavBuffer = await response.arrayBuffer();
      if (!wavBuffer.byteLength) return null;
      if (canUseMediaElement()) {
        const blobUrl = URL.createObjectURL(new Blob([wavBuffer], {type: "audio/wav"}));
        this.remember(this.blobUrlCache, key, blobUrl, oldUrl => URL.revokeObjectURL(oldUrl));
        return {blobUrl, decoded: null, wavBuffer};
      }
      this.remember(this.rawCache, key, wavBuffer);
      return {blobUrl: null, decoded: null, wavBuffer};
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
    }
  }

  stopMediaElement() {
    const active = this.activeElement;
    if (!active) return;
    this.activeElement = null;
    active.finish(false);
  }

  playWithMediaElement(blobUrl, {signal = null, onStart = null} = {}) {
    if (signal?.aborted) return Promise.resolve(false);
    this.stopMediaElement();
    if (!this.player) {
      this.player = new Audio();
      this.player.preload = "auto";
    }
    const player = this.player;
    player.volume = this.volume;

    return new Promise(resolve => {
      let settled = false;
      const cleanup = () => {
        player.removeEventListener("ended", onEnded);
        player.removeEventListener("error", onError);
        signal?.removeEventListener("abort", onAbort);
      };
      const finish = played => {
        if (settled) return;
        settled = true;
        cleanup();
        if (this.activeElement?.finish === finish) this.activeElement = null;
        if (!played) {
          try {
            player.pause();
            player.currentTime = 0;
          } catch { /* Ignore pause errors. */ }
        }
        resolve(played);
      };
      const onEnded = () => finish(true);
      const onError = () => finish(false);
      const onAbort = () => finish(false);

      this.activeElement = {finish};
      player.addEventListener("ended", onEnded, {once: true});
      player.addEventListener("error", onError, {once: true});
      signal?.addEventListener("abort", onAbort, {once: true});

      player.pause();
      player.src = blobUrl;
      player.currentTime = 0;
      const playPromise = player.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(() => {
          if (!settled) onStart?.();
        }).catch(() => finish(false));
      } else {
        onStart?.();
      }
    });
  }

  async speak(text, language, {
    audio, signal = null, preferLocal = true, prefetch = null, allowFallback = true, onStart = null,
  } = {}) {
    if (!text || signal?.aborted) return {played: false, engine: "none"};
    const key = this.cacheKey(language, text);
    if (preferLocal) {
      const payload = await (prefetch ?? this.fetchAudio(text, language, {signal}));
      if (signal?.aborted) return {played: false, engine: "none"};
      if (payload) {
        // Play via HTMLAudioElement in browsers so Chrome/Safari AEC tracks and cancels speaker playback.
        if (payload.blobUrl && canUseMediaElement()) {
          const played = await this.playWithMediaElement(payload.blobUrl, {signal, onStart});
          if (played || signal?.aborted) return {played, engine: "local"};
        }
        if (audio?.playSpeechBuffer && (payload.decoded || payload.wavBuffer)) {
          try {
            onStart?.();
            const {played, audioBuffer} = await audio.playSpeechBuffer(payload.wavBuffer, {
              decoded: payload.decoded,
              signal,
            });
            if (audioBuffer) this.remember(this.decodedCache, key, audioBuffer);
            if (played || signal?.aborted) return {played, engine: "local"};
          } catch {
            if (signal?.aborted) return {played: false, engine: "none"};
          }
        }
      }
    }
    if (!allowFallback || signal?.aborted) return {played: false, engine: "none"};
    const played = await speakWithBrowserSynthesis(text, language, signal, onStart);
    return {played, engine: played ? "browser" : "none"};
  }

  stop(audio) {
    this.stopMediaElement();
    audio?.stopSpeech();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch { /* Ignore cancel errors. */ }
    }
  }
}
