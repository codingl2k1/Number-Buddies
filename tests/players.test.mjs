import test from "node:test";
import assert from "node:assert/strict";
import {DEFAULT_PLAYER, PLAYER_LIMIT, addPlayer, canAddPlayer, editDefaultPlayer, getPlayerAvatar, normalizePlayers, removePlayer, setPlayerAvatar} from "../resources/players.js";

const id = index => index.toString(16).padStart(32, "0");

test("legacy profiles keep their IDs and get usable animal avatars", () => {
  const saved = normalizePlayers({active: id(1), named: [{id: id(1), name: "Maya"}]});
  assert.equal(saved.active, id(1));
  assert.equal(saved.named[0].name, "Maya");
  assert.equal(getPlayerAvatar(saved, DEFAULT_PLAYER), "bunny");
  assert.equal(getPlayerAvatar(saved, id(1)), "fox");
  assert.equal(getPlayerAvatar(normalizePlayers({named: [{id: id(1), name: "Maya", avatar: "unknown"}]}), id(1)), "fox");
});

test("avatar edits keep the player ID, selection, and other players' avatars", () => {
  const original = addPlayer(normalizePlayers(null), {id: id(1), name: "Maya", avatar: "cat"});
  const updated = setPlayerAvatar(original, DEFAULT_PLAYER, "panda");
  const edited = setPlayerAvatar(updated, id(1), "frog");
  assert.deepEqual(edited.named, [{id: id(1), name: "Maya", avatar: "frog"}]);
  assert.equal(edited.active, id(1));
  assert.equal(edited.defaultAvatar, "panda");
  assert.equal(original.defaultAvatar, "bunny");
  assert.equal(original.named[0].avatar, "cat");
  assert.equal(setPlayerAvatar(edited, id(2), "bear"), null);
});

test("the default player's display name survives reload and can return to the localized label", () => {
  const saved = normalizePlayers({active: DEFAULT_PLAYER, defaultAvatar: "cat", named: [{id: id(1), name: "Maya"}]});
  assert.equal(saved.defaultName, "");
  const edited = editDefaultPlayer(saved, {name: "  Alex  ", avatar: "cat"});
  const reloaded = normalizePlayers(JSON.parse(JSON.stringify(edited)));
  assert.equal(reloaded.defaultName, "Alex");
  assert.equal(reloaded.active, DEFAULT_PLAYER);
  assert.equal(reloaded.defaultAvatar, saved.defaultAvatar);
  assert.deepEqual(reloaded.named, saved.named);
  assert.equal(editDefaultPlayer(reloaded, {name: "默认玩家", avatar: "cat"}).defaultName, "");
});

test("the profile limit includes Default Player and preserves larger legacy rosters", () => {
  let players = normalizePlayers(null);
  for (let count = 1; count < PLAYER_LIMIT; count++) {
    players = addPlayer(players, {id: id(count), name: `Player ${count}`, avatar: "bear"});
  }
  assert.equal(players.named.length + 1, PLAYER_LIMIT);
  assert.equal(canAddPlayer(players), false);
  assert.equal(addPlayer(players, {id: id(5), name: "Another player", avatar: "bunny"}), null);

  const older = normalizePlayers({named: [...players.named, {id: id(5), name: "Older player"}], active: id(5)});
  assert.equal(older.named.length, PLAYER_LIMIT);
  assert.equal(older.active, id(5));
  assert.equal(canAddPlayer(older), false);
});

test("only named players can be removed, and removal frees a slot", () => {
  let players = normalizePlayers(null);
  for (let count = 1; count < PLAYER_LIMIT; count++) {
    players = addPlayer(players, {id: id(count), name: `Player ${count}`, avatar: "cat"});
  }
  assert.equal(removePlayer(players, DEFAULT_PLAYER), null);
  assert.equal(removePlayer(players, id(9)), null);
  const inactive = removePlayer(players, id(1));
  assert.equal(canAddPlayer(inactive), true);
  assert.equal(inactive.active, players.active);
  assert.deepEqual(inactive.pendingDeletes, [id(1)]);

  const active = removePlayer(inactive, inactive.active);
  assert.equal(active.active, DEFAULT_PLAYER);
  assert.deepEqual(active.named.map(player => player.id), [id(2)]);
  assert.deepEqual(active.pendingDeletes, [id(1), players.active]);
  assert.deepEqual(normalizePlayers({
    ...active, pendingDeletes: [...active.pendingDeletes, id(2), DEFAULT_PLAYER, id(1)],
  }).pendingDeletes, active.pendingDeletes);
});
