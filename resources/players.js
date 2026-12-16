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

function savedAvatar(value, fallback = AVATARS[0].id) {
  return AVATARS.some(avatar => avatar.id === value) ? value : fallback;
}

function savedDefaultName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return DEFAULT_PLAYER_LABEL.some(label => label.toLowerCase() === name.toLowerCase()) ? "" : name;
}

const isNamedPlayerId = id => typeof id === "string" && /^[a-f0-9]{32}$/.test(id);

export function normalizePlayers(saved) {
  const named = Array.isArray(saved?.named) ? saved.named.filter(player =>
    player && isNamedPlayerId(player.id) && typeof player.name === "string" && player.name.trim())
    .map((player, index) => ({
      ...player,
      avatar: savedAvatar(player.avatar, AVATARS[(index + 1) % AVATARS.length].id),
    })) : [];
  const active = named.some(player => player.id === saved?.active) ? saved.active : DEFAULT_PLAYER;
  const pendingDeletes = Array.isArray(saved?.pendingDeletes) ? [...new Set(saved.pendingDeletes.filter(id =>
    isNamedPlayerId(id) && !named.some(player => player.id === id)))] : [];
  return {
    named, active, defaultAvatar: savedAvatar(saved?.defaultAvatar),
    defaultName: savedDefaultName(saved?.defaultName), pendingDeletes,
  };
}

export function getPlayerAvatar(players, id) {
  return id === DEFAULT_PLAYER ? players.defaultAvatar : players.named.find(player => player.id === id)?.avatar ?? AVATARS[0].id;
}

export function canAddPlayer(players) {
  return players.named.length + 1 < PLAYER_LIMIT;
}

export function addPlayer(players, {id, name, avatar}) {
  if (!canAddPlayer(players)) return null;
  return {...players, active: id, named: [...players.named, {id, name, avatar: savedAvatar(avatar)}]};
}

export function setPlayerAvatar(players, id, avatar) {
  if (!AVATARS.some(candidate => candidate.id === avatar)) return null;
  if (id === DEFAULT_PLAYER) return {...players, defaultAvatar: avatar};
  if (!players.named.some(player => player.id === id)) return null;
  return {...players, named: players.named.map(player => player.id === id ? {...player, avatar} : player)};
}

export function editDefaultPlayer(players, {name, avatar}) {
  const updated = setPlayerAvatar(players, DEFAULT_PLAYER, avatar);
  return updated && {...updated, defaultName: savedDefaultName(name)};
}

export function removePlayer(players, id) {
  if (id === DEFAULT_PLAYER || !players.named.some(player => player.id === id)) return null;
  return {
    ...players,
    named: players.named.filter(player => player.id !== id),
    active: players.active === id ? DEFAULT_PLAYER : players.active,
    pendingDeletes: [...players.pendingDeletes, id],
  };
}
