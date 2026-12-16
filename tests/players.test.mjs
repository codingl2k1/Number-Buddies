import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PLAYER,
  PLAYER_LIMIT,
  canAddPlayer,
  getPlayer,
  getPlayerAvatar,
  isNameTaken,
  nextUnusedAvatar,
  normalizeRoster,
  removeRosterProfile,
  upsertRosterProfile,
} from "../resources/players.js";

const id = index => index.toString(16).padStart(32, "0");

test("roster always includes default player first and normalizes avatars", () => {
  const roster = normalizeRoster([{id: id(1), name: "Maya", avatar: "unknown"}]);
  assert.equal(roster.length, 2);
  assert.equal(roster[0].id, DEFAULT_PLAYER);
  assert.equal(getPlayerAvatar(roster, DEFAULT_PLAYER), "bunny");
  assert.equal(getPlayerAvatar(roster, id(1)), "fox");
});

test("default player custom name survives normalization and localized labels reset to empty", () => {
  const renamed = normalizeRoster([{id: DEFAULT_PLAYER, name: "  Alex  ", avatar: "cat"}]);
  assert.equal(getPlayer(renamed, DEFAULT_PLAYER).name, "Alex");
  assert.equal(getPlayerAvatar(renamed, DEFAULT_PLAYER), "cat");

  const reset = normalizeRoster([{id: DEFAULT_PLAYER, name: "默认玩家", avatar: "cat"}]);
  assert.equal(getPlayer(reset, DEFAULT_PLAYER).name, "");
});

test("profile limit includes Default Player and preserves larger transferred rosters", () => {
  let roster = normalizeRoster([]);
  for (let count = 1; count < PLAYER_LIMIT; count++) {
    roster = upsertRosterProfile(roster, {id: id(count), name: `Player ${count}`, avatar: "bear"});
  }
  assert.equal(roster.length, PLAYER_LIMIT);
  assert.equal(canAddPlayer(roster), false);

  const larger = normalizeRoster([
    ...roster,
    {id: id(5), name: "Transferred Kid", avatar: "frog"},
  ]);
  assert.equal(larger.length, PLAYER_LIMIT + 1);
  assert.equal(canAddPlayer(larger), false);
});

test("name conflict detection and unused avatar picking work cleanly", () => {
  const roster = normalizeRoster([
    {id: DEFAULT_PLAYER, name: "Alex", avatar: "bunny"},
    {id: id(1), name: "Maya", avatar: "fox"},
  ]);
  assert.equal(isNameTaken(roster, "maya"), true);
  assert.equal(isNameTaken(roster, "Maya", {excludeId: id(1)}), false);
  assert.equal(isNameTaken(roster, "Default Player"), true);
  assert.equal(isNameTaken(roster, "Default Player", {excludeId: DEFAULT_PLAYER, editingDefault: true}), false);
  assert.equal(nextUnusedAvatar(roster), "panda");
});

test("only named players can be removed from the roster", () => {
  const roster = normalizeRoster([
    {id: DEFAULT_PLAYER, name: "", avatar: "bunny"},
    {id: id(1), name: "Maya", avatar: "fox"},
  ]);
  assert.equal(removeRosterProfile(roster, DEFAULT_PLAYER), null);
  assert.equal(removeRosterProfile(roster, id(9)), null);
  const removed = removeRosterProfile(roster, id(1));
  assert.equal(removed.length, 1);
  assert.equal(removed[0].id, DEFAULT_PLAYER);
});
