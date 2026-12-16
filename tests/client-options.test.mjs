import test from "node:test";
import assert from "node:assert/strict";
import {CLIENT_OPTIONS_KEY, ClientOptionsStore, DEFAULT_PLAYER} from "../resources/storage/client-options.js";

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key: index => [...map.keys()][index] ?? null,
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
  };
}

const validChoices = {
  duration: ["3", "5", "unlimited"],
  pace: ["relaxed", "normal", "fast"],
  operation: ["add", "sub", "mixed"],
  difficulty: ["seedling", "explorer"],
  scene: ["meadow", "lagoon"],
};

test("device audio/voice options stay shared while round & language stay per-player", () => {
  const storage = memoryStorage();
  const store = new ClientOptionsStore({storage, validChoices, defaultSceneId: "meadow"});
  const mayaId = "a".repeat(32);

  store.saveEffectiveOptions(DEFAULT_PLAYER, {
    duration: "3", pace: "fast", operation: "sub", difficulty: "explorer", language: "en", scene: "lagoon",
    music: 0.4, sfx: 0.8, musicEnabled: false, sfxEnabled: true, handsFree: false, voiceBroadcast: false,
  });

  // Maya inherits shared device audio/voice but defaults for her own round/language options.
  const mayaInitial = store.getEffectiveOptions(mayaId);
  assert.equal(mayaInitial.musicEnabled, false);
  assert.equal(mayaInitial.handsFree, false);
  assert.equal(mayaInitial.language, "zh");
  assert.equal(mayaInitial.difficulty, "seedling");
  assert.equal(mayaInitial.scene, "meadow");

  // Updating Maya's round options does not alter Default Player's round options.
  store.updateOption(mayaId, "difficulty", "explorer");
  store.updateOption(mayaId, "language", "en");
  assert.equal(store.getEffectiveOptions(DEFAULT_PLAYER).duration, "3");
  assert.equal(store.getEffectiveOptions(mayaId).difficulty, "explorer");

  // Reloading from storage preserves everything cleanly under a single key.
  const reloaded = new ClientOptionsStore({storage, validChoices, defaultSceneId: "meadow"});
  assert.ok(storage.getItem(CLIENT_OPTIONS_KEY));
  assert.equal(reloaded.getEffectiveOptions(DEFAULT_PLAYER).scene, "lagoon");
  assert.equal(reloaded.getEffectiveOptions(mayaId).language, "en");
  assert.equal(reloaded.getEffectiveOptions(mayaId).music, 0.4);
});

test("invalid stored values are clamped or reset to defaults and deleted players are pruned", () => {
  const storage = memoryStorage({
    [CLIENT_OPTIONS_KEY]: JSON.stringify({
      schemaVersion: 1,
      activePlayerId: "b".repeat(32),
      device: {audio: {music: 99, sfx: -5, musicEnabled: "yes"}, voice: {handsFree: 1}},
      playerOptions: {
        ["b".repeat(32)]: {language: "fr", round: {duration: "99", scene: "unknown", pace: "fast"}},
      },
    }),
  });
  const store = new ClientOptionsStore({storage, validChoices, defaultSceneId: "meadow"});
  const opts = store.getEffectiveOptions("b".repeat(32));
  assert.equal(opts.music, 1);
  assert.equal(opts.sfx, 0);
  assert.equal(opts.musicEnabled, true);
  assert.equal(opts.handsFree, true);
  assert.equal(opts.language, "zh");
  assert.equal(opts.duration, "5");
  assert.equal(opts.scene, "meadow");
  assert.equal(opts.pace, "fast");

  assert.equal(store.removePlayerOptions("b".repeat(32)), true);
  assert.equal(store.removePlayerOptions(DEFAULT_PLAYER), false);
});
