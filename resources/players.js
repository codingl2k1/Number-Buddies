export const DEFAULT_PLAYER = "default";
export const DEFAULT_PLAYER_LABEL = ["Default Player", "默认玩家"];
export const PLAYER_LIMIT = 4;
export const AVATARS = [
  {id: "bunny", name: ["Bunny", "小兔"]},
  {id: "fox", name: ["Fox", "狐狸"]},
  {id: "panda", name: ["Panda", "熊猫"]},
  {id: "bear", name: ["Bear", "小熊"]},
  {id: "cat", name: ["Cat", "小猫"]},
  {id: "frog", name: ["Frog", "青蛙"]},
];

export const isNamedPlayerId = id => typeof id === "string" && /^[a-f0-9]{32}$/.test(id);

export function savedAvatar(value, fallback = AVATARS[0].id) {
  return AVATARS.some(avatar => avatar.id === value) ? value : fallback;
}

export function savedDefaultName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return DEFAULT_PLAYER_LABEL.some(label => label.toLowerCase() === name.toLowerCase()) ? "" : name;
}

export function normalizeRoster(items) {
  const list = Array.isArray(items) ? items : [];
  let defaultEntry = null;
  const named = [];
  const seen = new Set();

  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const id = raw.id;
    if (id === DEFAULT_PLAYER) {
      if (!defaultEntry) {
        defaultEntry = {
          id: DEFAULT_PLAYER,
          name: savedDefaultName(raw.name),
          avatar: savedAvatar(raw.avatar, AVATARS[0].id),
          isDefault: true,
          revision: Number.isSafeInteger(raw.revision) ? raw.revision : 0,
          existsOnDisk: Boolean(raw.existsOnDisk),
          fileName: typeof raw.fileName === "string" ? raw.fileName : "default.json",
          updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
        };
      }
      continue;
    }
    if (!isNamedPlayerId(id) || seen.has(id)) continue;
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (!name) continue;
    seen.add(id);
    named.push({
      id,
      name,
      avatar: savedAvatar(raw.avatar, AVATARS[(named.length + 1) % AVATARS.length].id),
      isDefault: false,
      revision: Number.isSafeInteger(raw.revision) ? raw.revision : 0,
      existsOnDisk: raw.existsOnDisk !== false,
      fileName: typeof raw.fileName === "string" ? raw.fileName : `${id}.json`,
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
    });
  }

  if (!defaultEntry) {
    defaultEntry = {
      id: DEFAULT_PLAYER,
      name: "",
      avatar: AVATARS[0].id,
      isDefault: true,
      revision: 0,
      existsOnDisk: false,
      fileName: "default.json",
      updatedAt: "",
    };
  }

  return [defaultEntry, ...named];
}

export function getPlayer(roster, id) {
  return roster.find(player => player.id === id) ?? null;
}

export function getPlayerAvatar(roster, id) {
  return getPlayer(roster, id)?.avatar ?? AVATARS[0].id;
}

export function canAddPlayer(roster) {
  return roster.length < PLAYER_LIMIT;
}

export function nextUnusedAvatar(roster) {
  const used = new Set(roster.map(player => player.avatar));
  return (AVATARS.find(avatar => !used.has(avatar.id)) ?? AVATARS[0]).id;
}

export function isNameTaken(roster, name, {excludeId = null, editingDefault = false} = {}) {
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed) return false;
  const lowered = trimmed.toLowerCase();
  const names = roster
    .filter(player => player.id !== excludeId)
    .map(player => player.name)
    .filter(Boolean);
  if (!editingDefault) {
    names.push(...DEFAULT_PLAYER_LABEL);
  }
  return names.some(used => used.toLowerCase() === lowered);
}

export function upsertRosterProfile(roster, summary) {
  if (!summary?.id) return roster;
  const exists = roster.some(player => player.id === summary.id);
  const next = exists
    ? roster.map(player => player.id === summary.id ? {...player, ...summary} : player)
    : [...roster, summary];
  return normalizeRoster(next);
}

export function removeRosterProfile(roster, id) {
  if (id === DEFAULT_PLAYER || !roster.some(player => player.id === id)) return null;
  return roster.filter(player => player.id !== id);
}
