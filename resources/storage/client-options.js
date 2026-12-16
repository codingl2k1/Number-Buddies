// Client browser game options persisted in localStorage under a single versioned key.

export const CLIENT_OPTIONS_KEY = "number-buddies.client";
export const CLIENT_OPTIONS_SCHEMA_VERSION = 1;
export const DEFAULT_PLAYER = "default";

export const DEFAULT_DEVICE_OPTIONS = Object.freeze({
  audio: Object.freeze({
    music: 0.18,
    sfx: 0.55,
    musicEnabled: true,
    sfxEnabled: true,
  }),
  voice: Object.freeze({
    handsFree: true,
    voiceBroadcast: true,
  }),
});

export const DEFAULT_ROUND_OPTIONS = Object.freeze({
  duration: "5",
  pace: "normal",
  operation: "add",
  difficulty: "seedling",
  scene: "meadow",
});

export const DEFAULT_LANGUAGE = "zh";

const AUDIO_KEYS = new Set(["music", "sfx", "musicEnabled", "sfxEnabled"]);
const VOICE_KEYS = new Set(["handsFree", "voiceBroadcast"]);
const ROUND_KEYS = new Set(["duration", "pace", "operation", "difficulty", "scene"]);

const clamp01 = value => Math.min(1, Math.max(0, value));

function validChoice(choices, key, value, fallback) {
  const allowed = choices?.[key];
  if (Array.isArray(allowed)) {
    return allowed.includes(value) ? value : fallback;
  }
  return typeof value === "string" && value ? value : fallback;
}

export function normalizeDeviceOptions(raw) {
  const audioRaw = raw?.audio && typeof raw.audio === "object" ? raw.audio : {};
  const voiceRaw = raw?.voice && typeof raw.voice === "object" ? raw.voice : {};
  return {
    audio: {
      music: Number.isFinite(audioRaw.music) ? clamp01(audioRaw.music) : DEFAULT_DEVICE_OPTIONS.audio.music,
      sfx: Number.isFinite(audioRaw.sfx) ? clamp01(audioRaw.sfx) : DEFAULT_DEVICE_OPTIONS.audio.sfx,
      musicEnabled: typeof audioRaw.musicEnabled === "boolean" ? audioRaw.musicEnabled : DEFAULT_DEVICE_OPTIONS.audio.musicEnabled,
      sfxEnabled: typeof audioRaw.sfxEnabled === "boolean" ? audioRaw.sfxEnabled : DEFAULT_DEVICE_OPTIONS.audio.sfxEnabled,
    },
    voice: {
      handsFree: typeof voiceRaw.handsFree === "boolean" ? voiceRaw.handsFree : DEFAULT_DEVICE_OPTIONS.voice.handsFree,
      voiceBroadcast: typeof voiceRaw.voiceBroadcast === "boolean" ? voiceRaw.voiceBroadcast : DEFAULT_DEVICE_OPTIONS.voice.voiceBroadcast,
    },
  };
}

export function normalizePlayerOptions(raw, {validChoices = null, defaultSceneId = DEFAULT_ROUND_OPTIONS.scene} = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const roundRaw = source.round && typeof source.round === "object" ? source.round : {};
  const language = source.language === "en" || source.language === "zh" ? source.language : DEFAULT_LANGUAGE;
  return {
    language,
    round: {
      duration: validChoice(validChoices, "duration", roundRaw.duration, DEFAULT_ROUND_OPTIONS.duration),
      pace: validChoice(validChoices, "pace", roundRaw.pace, DEFAULT_ROUND_OPTIONS.pace),
      operation: validChoice(validChoices, "operation", roundRaw.operation, DEFAULT_ROUND_OPTIONS.operation),
      difficulty: validChoice(validChoices, "difficulty", roundRaw.difficulty, DEFAULT_ROUND_OPTIONS.difficulty),
      scene: validChoice(validChoices, "scene", roundRaw.scene, defaultSceneId),
    },
  };
}

export function normalizeClientState(raw, config = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const activePlayerId = typeof source.activePlayerId === "string" && source.activePlayerId
    ? source.activePlayerId
    : DEFAULT_PLAYER;
  const device = normalizeDeviceOptions(source.device);
  const playerOptions = {};
  if (source.playerOptions && typeof source.playerOptions === "object") {
    for (const [playerId, entry] of Object.entries(source.playerOptions)) {
      if (typeof playerId === "string" && playerId) {
        playerOptions[playerId] = normalizePlayerOptions(entry, config);
      }
    }
  }
  return {
    schemaVersion: CLIENT_OPTIONS_SCHEMA_VERSION,
    activePlayerId,
    device,
    playerOptions,
  };
}

export class ClientOptionsStore {
  constructor({storage = globalThis.localStorage, validChoices = null, defaultSceneId = DEFAULT_ROUND_OPTIONS.scene} = {}) {
    this.storage = storage;
    this.config = {validChoices, defaultSceneId};
    this.state = this.load();
  }

  readRaw() {
    try {
      const text = this.storage?.getItem(CLIENT_OPTIONS_KEY);
      return text ? JSON.parse(text) : null;
    } catch {
      return null;
    }
  }

  load() {
    this.state = normalizeClientState(this.readRaw(), this.config);
    return this.state;
  }

  save() {
    try {
      this.storage?.setItem(CLIENT_OPTIONS_KEY, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  }

  getActivePlayerId() {
    return this.state.activePlayerId || DEFAULT_PLAYER;
  }

  setActivePlayerId(playerId) {
    const id = typeof playerId === "string" && playerId ? playerId : DEFAULT_PLAYER;
    if (this.state.activePlayerId === id) return true;
    this.state.activePlayerId = id;
    return this.save();
  }

  getEffectiveOptions(playerId = this.getActivePlayerId()) {
    const playerEntry = normalizePlayerOptions(this.state.playerOptions[playerId], this.config);
    return {
      ...playerEntry.round,
      language: playerEntry.language,
      ...this.state.device.audio,
      ...this.state.device.voice,
    };
  }

  saveEffectiveOptions(playerId, flatSettings) {
    const id = typeof playerId === "string" && playerId ? playerId : DEFAULT_PLAYER;
    const source = flatSettings && typeof flatSettings === "object" ? flatSettings : {};
    this.state.device = normalizeDeviceOptions({
      audio: {
        music: source.music,
        sfx: source.sfx,
        musicEnabled: source.musicEnabled,
        sfxEnabled: source.sfxEnabled,
      },
      voice: {
        handsFree: source.handsFree,
        voiceBroadcast: source.voiceBroadcast,
      },
    });
    this.state.playerOptions[id] = normalizePlayerOptions({
      language: source.language,
      round: {
        duration: source.duration,
        pace: source.pace,
        operation: source.operation,
        difficulty: source.difficulty,
        scene: source.scene,
      },
    }, this.config);
    return this.save();
  }

  updateOption(playerId, key, value) {
    const effective = this.getEffectiveOptions(playerId);
    if (!AUDIO_KEYS.has(key) && !VOICE_KEYS.has(key) && !ROUND_KEYS.has(key) && key !== "language") {
      return false;
    }
    effective[key] = value;
    return this.saveEffectiveOptions(playerId, effective);
  }

  removePlayerOptions(playerId) {
    if (!playerId || playerId === DEFAULT_PLAYER || !(playerId in this.state.playerOptions)) return false;
    delete this.state.playerOptions[playerId];
    return this.save();
  }
}
