// Sticker Book catalog, collection records, and language and seasonal rules.

import {ZH_PAGES, ZH_STICKERS} from "./zh-pack.js";
import {EN_PAGES, EN_STICKERS} from "./en-pack.js";
import {XMAS_PAGES, XMAS_STICKERS} from "./xmas-pack.js";
import {QUANZHOU_PAGES, QUANZHOU_STICKERS} from "./quanzhou-pack.js";

export const ALBUMS = [
  {
    id: "zh",
    icon: "🎀",
    title: ["Mandarin Album", "中文贴纸册"],
    shortTitle: ["Mandarin", "中文册"],
    subtitle: ["8 pages · Earned in Mandarin mode", "共 8 页 · 普通话模式答题解锁"],
    accent: "#f48fb1",
    tabBg: "#ffe7ef",
    ruleNote: [
      "Play in Mandarin mode to collect stars and unlock all 8 pages!",
      "在普通话模式下答题收集星星与成就，即可解锁全部 8 页中文专属贴纸！",
    ],
  },
  {
    id: "en",
    icon: "🌍",
    title: ["Euro English Album", "欧陆英语册"],
    shortTitle: ["English", "英语册"],
    subtitle: ["4 pages · Sweden, NL, France, Germany & Spain", "共 4 页 · 英语模式专属 · 欧陆五国奇遇"],
    accent: "#eb9660",
    tabBg: "#fff0e3",
    ruleNote: [
      "Play in English mode to earn stars and explore Sweden, Netherlands, France, Germany & Spain!",
      "必须在英语模式下答题获得星星与成就，才能解锁瑞典、荷兰、法国、德国、西班牙 4 页贴纸！",
    ],
  },
  {
    id: "christmas",
    icon: "🎄",
    title: ["Christmas Limited", "圣诞限定册"],
    shortTitle: ["Christmas", "圣诞限定"],
    subtitle: ["2 pages · English mode in December only", "共 2 页 · 每年 12 月英语模式限定"],
    accent: "#4aa674",
    tabBg: "#e3f6ea",
    ruleNote: [
      "Earnable in English mode every December only (unfinished progress resets each new year).",
      "仅限每年 12 月在英语模式下答题累积解锁（未解锁进度跨年不保留，已获得贴纸永久珍藏）。",
    ],
  },
  {
    id: "quanzhou",
    icon: "🏮",
    title: ["Quanzhou Album", "泉州贴纸册"],
    shortTitle: ["Quanzhou", "泉州册"],
    subtitle: ["2 pages · Earned in the Quanzhou scene", "共 2 页 · 泉州场景答题解锁"],
    accent: "#d78161",
    tabBg: "#ffeadd",
    ruleNote: [
      "Play in the Quanzhou scene in Mandarin or English to earn these stickers!",
      "选择「泉州」场景，用普通话或英语答题都能解锁本册贴纸！",
    ],
  },
];

export const STICKER_PAGES = [...ZH_PAGES, ...EN_PAGES, ...XMAS_PAGES, ...QUANZHOU_PAGES];
export const STICKERS = [...ZH_STICKERS, ...EN_STICKERS, ...XMAS_STICKERS, ...QUANZHOU_STICKERS];

// Preserved legacy boy-edition drafts folded away for future expansion.
export const PENDING_PACKS = [
  {
    id: "boys",
    name: ["Adventure Pack (Boy Edition)", "男孩探险册"],
    status: ["Planned · Coming Soon", "待设计 · 规划中"],
    description: [
      "Dinosaur, Rocket, and more adventure stickers are archived here for a future Boy Edition.",
      "原版的恐龙、火箭等贴纸已收纳于此，留作后续「男孩探险版」贴纸册。",
    ],
    stickers: [
      {
        id: "dinosaur",
        name: ["Dinosaur", "恐龙"],
        art: `
          <g transform="translate(8 8)" stroke="#354841" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7 45c7 4 13 1 16-4 3-5 3-12 8-17l-2-7 7 2 6-7 2 6q12-1 12 11 0 7-15 7l-1 12q11-2 12 4H21Q10 53 7 45Z" fill="#83c889"/>
            <path d="M41 27v.1m9 4v.1M26 44l6-2" stroke-width="3"/>
            <path d="m18 40 3-6 6 2" fill="#e7ce63"/>
          </g>
        `,
      },
      {
        id: "rocket",
        name: ["Rocket", "火箭"],
        art: `
          <g transform="translate(8 8)" stroke="#354841" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m25 36-13 8 4-14 10-4m10 14 7 7 5-13-4-6" fill="#ff967b"/>
            <path d="M23 38C21 23 34 9 49 7c2 16-8 31-16 35Z" fill="#efefe4"/>
            <circle cx="37" cy="23" r="5" fill="#78cbdc"/>
            <path d="M28 45c5 4-2 10-10 12 1-6 3-12 10-12Z" fill="#ffd76e"/>
          </g>
        `,
      },
    ],
  },
];

export const ALBUM_BY_ID = new Map(ALBUMS.map(album => [album.id, album]));
export const STICKER_BY_ID = new Map(STICKERS.map(item => [item.id, item]));

export function isDecember(now = new Date()) {
  return now.getMonth() === 11;
}

export function createTrackStats() {
  return {
    totalSolved: 0,
    bestStreak: 0,
    roundsCompleted: 0,
    lagoonSolved: 0,
    subSolved: 0,
    quickSolved: 0,
    lightningSolved: 0,
  };
}

function safeNonNegInt(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function normalizeTrackStats(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    totalSolved: safeNonNegInt(source.totalSolved),
    bestStreak: safeNonNegInt(source.bestStreak),
    roundsCompleted: safeNonNegInt(source.roundsCompleted),
    lagoonSolved: safeNonNegInt(source.lagoonSolved),
    subSolved: safeNonNegInt(source.subSolved),
    quickSolved: safeNonNegInt(source.quickSolved),
    lightningSolved: safeNonNegInt(source.lightningSolved),
  };
}

function normalizeTrack(raw, {year = null} = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const track = {
    stars: safeNonNegInt(source.stars),
    stats: normalizeTrackStats(source.stats),
  };
  if (year !== null) {
    track.year = Number.isSafeInteger(source.year) ? source.year : year;
  }
  return track;
}

export function albumPages(albumId) {
  return STICKER_PAGES.filter(page => page.album === albumId);
}

export function albumStickers(albumId) {
  return STICKERS.filter(item => item.album === albumId);
}

export function albumSpreads(albumId) {
  const pages = albumPages(albumId);
  const spreads = [];
  for (let index = 0; index < pages.length; index += 2) {
    spreads.push(pages.slice(index, index + 2));
  }
  return spreads;
}

export function albumTrack(rewards, albumId) {
  return rewards.tracks[albumId] ?? rewards.tracks.zh;
}

export function syncSeasonalProgress(rewards, now = new Date()) {
  const currentYear = now.getFullYear();
  const xmas = rewards.tracks.christmas;
  if (xmas.year !== currentYear) {
    xmas.year = currentYear;
    xmas.stars = 0;
    xmas.stats = createTrackStats();
    return true;
  }
  return false;
}

export function stickerProgress(item, rewards, now = new Date()) {
  const track = albumTrack(rewards, item.album);
  const staleChristmas = item.album === "christmas" && track.year !== now.getFullYear();
  const raw = staleChristmas ? 0 : Math.max(0, Number(item.value(track)) || 0);
  const current = Math.min(raw, item.target);
  const remaining = Math.max(0, item.target - raw);
  const seasonOpen = item.album !== "christmas" || isDecember(now);
  return {current, target: item.target, remaining, met: seasonOpen && raw >= item.target};
}

export const REWARDS_VERSION = 5;

export function stickerState(item, rewards) {
  if (rewards.stickers.placed.includes(item.id)) return "placed";
  if (rewards.stickers.unlocked.includes(item.id)) return "ready";
  return "locked";
}

export function unplacedStickerIds(rewards, albumId = null) {
  return rewards.stickers.unlocked.filter(id => {
    const item = STICKER_BY_ID.get(id);
    if (!item || rewards.stickers.placed.includes(id)) return false;
    return albumId ? item.album === albumId : true;
  });
}

export function defaultAlbumForLanguage(language, rewards) {
  const primary = language === "en" ? "en" : "zh";
  if (unplacedStickerIds(rewards, primary).length > 0) return primary;
  if (primary === "en" && unplacedStickerIds(rewards, "christmas").length > 0) return "christmas";
  for (const album of ALBUMS) {
    if (unplacedStickerIds(rewards, album.id).length > 0) return album.id;
  }
  return primary;
}

export function evaluateStickers(rewards, {now = new Date(), albums = null} = {}) {
  const newlyEarned = [];
  const allowedAlbums = albums ? new Set(albums) : null;
  for (const item of STICKERS) {
    if (allowedAlbums && !allowedAlbums.has(item.album)) continue;
    if (item.album === "christmas" && !isDecember(now)) continue;
    if (rewards.stickers.unlocked.includes(item.id)) continue;
    if (stickerProgress(item, rewards, now).met) {
      rewards.stickers.unlocked.push(item.id);
      newlyEarned.push(item.id);
    }
  }
  return newlyEarned;
}

function applyAnswerToTrack(track, {earned, bonusTier, scene, op, streak}) {
  track.stars += earned;
  track.stats.totalSolved++;
  if (scene === "lagoon") track.stats.lagoonSolved++;
  if (op === "-") track.stats.subSolved++;
  if (bonusTier !== "none") track.stats.quickSolved++;
  if (bonusTier === "lightning") track.stats.lightningSolved++;
  track.stats.bestStreak = Math.max(track.stats.bestStreak, streak);
}

function earningAlbums(language, answeredInQuanzhou, now) {
  const albums = [language === "en" ? "en" : "zh"];
  if (language === "en" && isDecember(now)) albums.push("christmas");
  if (answeredInQuanzhou) albums.push("quanzhou");
  return albums;
}

export function recordAnswer(rewards, {
  language = "zh",
  earned = 0,
  bonusTier = "none",
  scene = "meadow",
  op = "+",
  streak = 0,
  sceneStreak = streak,
  now = new Date(),
} = {}) {
  const seasonalReset = syncSeasonalProgress(rewards, now);
  const albums = earningAlbums(language, scene === "quanzhou", now);
  for (const albumId of albums) {
    applyAnswerToTrack(rewards.tracks[albumId], {
      earned, bonusTier, scene, op,
      streak: albumId === "quanzhou" ? sceneStreak : streak,
    });
  }
  const newlyEarned = evaluateStickers(rewards, {now, albums});
  return {newlyEarned, seasonalReset};
}

export function recordRoundCompleted(rewards, {language = "zh", answeredInQuanzhou = false, now = new Date()} = {}) {
  const seasonalReset = syncSeasonalProgress(rewards, now);
  const albums = earningAlbums(language, answeredInQuanzhou, now);
  for (const albumId of albums) {
    rewards.tracks[albumId].stats.roundsCompleted++;
  }
  const newlyEarned = evaluateStickers(rewards, {now, albums});
  return {newlyEarned, seasonalReset};
}

export function normalizeRewards(saved, now = new Date()) {
  const current = saved?.version === REWARDS_VERSION ? saved : {};
  const rawUnlocked = Array.isArray(current.stickers?.unlocked) ? current.stickers.unlocked : [];
  const rawPlaced = Array.isArray(current.stickers?.placed) ? current.stickers.placed : [];
  const unlocked = STICKERS.map(item => item.id).filter(id => rawUnlocked.includes(id));
  const tracks = {
    zh: normalizeTrack(current.tracks?.zh),
    en: normalizeTrack(current.tracks?.en),
    christmas: normalizeTrack(current.tracks?.christmas, {year: now.getFullYear()}),
    quanzhou: normalizeTrack(current.tracks?.quanzhou),
  };
  if (current.tracks && typeof current.tracks === "object") {
    for (const [key, value] of Object.entries(current.tracks)) {
      if (!(key in tracks) && value && typeof value === "object") {
        tracks[key] = structuredClone(value);
      }
    }
  }
  const rewards = {
    version: REWARDS_VERSION,
    tracks,
    stickers: {
      unlocked,
      placed: unlocked.filter(id => rawPlaced.includes(id)),
    },
  };
  syncSeasonalProgress(rewards, now);
  evaluateStickers(rewards, {now});
  return rewards;
}

export function stickerSvgMarkup(item, {mode = "placed"} = {}) {
  const filter = mode === "placed"
    ? ' filter="url(#sticker-diecut)"'
    : mode === "ready"
      ? ' filter="url(#sticker-ready-shadow)"'
      : ' filter="url(#sticker-silhouette)"';
  return `<svg class="sticker-art" viewBox="0 0 80 80" aria-hidden="true"><g${filter}>${item.art}</g></svg>`;
}
