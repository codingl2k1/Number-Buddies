// Sticker Book catalog, multi-album registry, language/seasonal gating, and save migration.

import {ZH_PAGES, ZH_STICKERS} from "./zh-pack.js";
import {EN_PAGES, EN_STICKERS} from "./en-pack.js";
import {XMAS_PAGES, XMAS_STICKERS} from "./xmas-pack.js";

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
];

export const STICKER_PAGES = [...ZH_PAGES, ...EN_PAGES, ...XMAS_PAGES];
export const STICKERS = [...ZH_STICKERS, ...EN_STICKERS, ...XMAS_STICKERS];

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
export const PAGE_BY_ID = new Map(STICKER_PAGES.map(page => [page.id, page]));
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

export function stickerState(item, rewards) {
  if (rewards.placed.includes(item.id)) return "placed";
  if (rewards.unlocked.includes(item.id)) return "ready";
  return "locked";
}

export function unplacedStickerIds(rewards, albumId = null) {
  return rewards.unlocked.filter(id => {
    const item = STICKER_BY_ID.get(id);
    if (!item || rewards.placed.includes(id)) return false;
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
    if (rewards.unlocked.includes(item.id)) continue;
    if (stickerProgress(item, rewards, now).met) {
      rewards.unlocked.push(item.id);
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

export function recordAnswer(rewards, {
  language = "zh",
  earned = 0,
  bonusTier = "none",
  scene = "meadow",
  op = "+",
  streak = 0,
  now = new Date(),
} = {}) {
  const seasonalReset = syncSeasonalProgress(rewards, now);
  const affectedAlbums = [];
  if (language === "en") {
    applyAnswerToTrack(rewards.tracks.en, {earned, bonusTier, scene, op, streak});
    affectedAlbums.push("en");
    if (isDecember(now)) {
      applyAnswerToTrack(rewards.tracks.christmas, {earned, bonusTier, scene, op, streak});
      affectedAlbums.push("christmas");
    }
  } else {
    applyAnswerToTrack(rewards.tracks.zh, {earned, bonusTier, scene, op, streak});
    affectedAlbums.push("zh");
  }
  const newlyEarned = evaluateStickers(rewards, {now, albums: affectedAlbums});
  return {newlyEarned, seasonalReset};
}

export function recordRoundCompleted(rewards, {language = "zh", now = new Date()} = {}) {
  const seasonalReset = syncSeasonalProgress(rewards, now);
  const affectedAlbums = [];
  if (language === "en") {
    rewards.tracks.en.stats.roundsCompleted++;
    affectedAlbums.push("en");
    if (isDecember(now)) {
      rewards.tracks.christmas.stats.roundsCompleted++;
      affectedAlbums.push("christmas");
    }
  } else {
    rewards.tracks.zh.stats.roundsCompleted++;
    affectedAlbums.push("zh");
  }
  const newlyEarned = evaluateStickers(rewards, {now, albums: affectedAlbums});
  return {newlyEarned, seasonalReset};
}

export const ORIGINAL_STICKER_IDS = new Set([
  "rainbow", "bird", "butterfly", "wand", "moon", "unicorn",
  "flower", "cat", "bunny", "ice-cream", "cupcake", "crown",
]);

export function normalizeRewards(saved, now = new Date()) {
  const currentYear = now.getFullYear();
  const savedVersion = Number.isSafeInteger(saved?.version) ? saved.version : 1;
  const hasV3Tracks = saved?.tracks && typeof saved.tracks === "object";
  const zhTrack = hasV3Tracks
    ? normalizeTrack(saved.tracks.zh)
    : normalizeTrack({stars: saved?.stars, stats: saved?.stats});
  const enTrack = hasV3Tracks && savedVersion >= 4
    ? normalizeTrack(saved.tracks.en)
    : normalizeTrack({});
  const christmasTrack = hasV3Tracks && savedVersion >= 4
    ? normalizeTrack(saved.tracks.christmas, {year: currentYear})
    : normalizeTrack({}, {year: currentYear});

  const rawUnlocked = Array.isArray(saved?.unlocked) ? saved.unlocked : [];
  const legacyIds = ["dinosaur", "rocket"];
  const legacyUnlocked = [
    ...new Set([
      ...(Array.isArray(saved?.legacyUnlocked) ? saved.legacyUnlocked : []),
      ...rawUnlocked.filter(id => legacyIds.includes(id)),
    ]),
  ];
  // When upgrading from pre-v4 saves (including early v3), reset all 72 newly added
  // stickers back to locked so only original Pages 1-2 progress carries over.
  const carryPool = savedVersion >= 4
    ? STICKERS.map(item => item.id)
    : STICKERS.map(item => item.id).filter(id => ORIGINAL_STICKER_IDS.has(id));
  const validUnlocked = carryPool.filter(id => rawUnlocked.includes(id));
  // Legacy saves didn't have `placed`: treat previously earned stickers as already placed.
  const rawPlaced = Array.isArray(saved?.placed) ? saved.placed : validUnlocked;
  const placed = validUnlocked.filter(id => rawPlaced.includes(id));

  const rewards = {
    version: 4,
    tracks: {
      zh: zhTrack,
      en: enTrack,
      christmas: christmasTrack,
    },
    unlocked: validUnlocked,
    placed,
    legacyUnlocked,
  };
  syncSeasonalProgress(rewards, now);
  evaluateStickers(rewards, {
    now,
    albums: isDecember(now) ? ["zh", "en", "christmas"] : ["zh", "en"],
  });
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
