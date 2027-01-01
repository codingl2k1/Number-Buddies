import test from "node:test";
import assert from "node:assert/strict";
import {
  ALBUMS,
  STICKER_PAGES,
  STICKERS,
  STICKER_BY_ID,
  isDecember,
  albumPages,
  albumStickers,
  albumSpreads,
  syncSeasonalProgress,
  stickerProgress,
  stickerState,
  unplacedStickerIds,
  defaultAlbumForLanguage,
  recordAnswer,
  recordRoundCompleted,
  normalizeRewards,
  stickerSvgMarkup,
} from "../resources/stickers/catalog.js";

test("Catalog structure has 8 ZH, 4 EN, 2 Christmas, and 2 Quanzhou pages (96 stickers total)", () => {
  assert.equal(ALBUMS.length, 4);
  assert.equal(albumPages("zh").length, 8);
  assert.equal(albumPages("en").length, 4);
  assert.equal(albumPages("christmas").length, 2);
  assert.equal(albumPages("quanzhou").length, 2);
  assert.equal(STICKER_PAGES.length, 16);

  assert.equal(albumStickers("zh").length, 48);
  assert.equal(albumStickers("en").length, 24);
  assert.equal(albumStickers("christmas").length, 12);
  assert.equal(albumStickers("quanzhou").length, 12);
  assert.equal(STICKERS.length, 96);

  assert.equal(albumSpreads("zh").length, 4);
  assert.equal(albumSpreads("en").length, 2);
  assert.equal(albumSpreads("christmas").length, 1);
  assert.equal(albumSpreads("quanzhou").length, 1);

  // Unique IDs and 6 stickers per page.
  assert.equal(STICKER_BY_ID.size, STICKERS.length);
  for (const page of STICKER_PAGES) {
    const items = STICKERS.filter(item => item.page === page.id);
    assert.equal(items.length, 6, `Page ${page.id} should have 6 stickers`);
    for (const item of items) {
      assert.equal(item.album, page.album);
      assert.equal(item.name.length, 2);
      assert.equal(item.unlockedNote.length, 2);
      assert.ok(typeof item.art === "string" && item.art.trim().length > 20, `Sticker ${item.id} has art`);
      assert.ok(stickerSvgMarkup(item).includes("<svg"));
    }
  }

  // Verify user-specified Chinese page sequence & flagship items.
  assert.deepEqual(
    albumPages("zh").map(p => p.id),
    ["sky", "sweet", "zoo", "china-heritage", "china-scenery", "aquarium", "jiangnan", "space-tech"],
  );
  assert.equal(STICKER_BY_ID.get("zh-greatwall")?.page, "china-heritage");
  assert.equal(STICKER_BY_ID.get("zh-flyinghorse")?.page, "china-heritage");
  assert.equal(STICKER_BY_ID.get("zh-dolphin")?.page, "aquarium");
  assert.equal(STICKER_BY_ID.get("zh-whale")?.page, "aquarium");
  assert.equal(STICKER_BY_ID.get("zh-sealion")?.page, "aquarium");
  assert.equal(STICKER_BY_ID.get("zh-umbrella")?.page, "jiangnan");
  assert.equal(STICKER_BY_ID.get("zh-tanghulu")?.page, "jiangnan");
  assert.equal(STICKER_BY_ID.get("zh-bridge")?.page, "jiangnan");

  // Verify English Euro pack covers all 5 countries and requested themes.
  const countries = new Set(albumStickers("en").map(item => item.country));
  assert.deepEqual([...countries].sort(), ["DE", "ES", "FR", "NL", "SE"]);
  assert.equal(STICKER_BY_ID.get("en-rhinecastle")?.country, "DE");
  assert.equal(STICKER_BY_ID.get("en-jamon")?.country, "ES");
  assert.equal(STICKER_BY_ID.get("en-bull")?.country, "ES");
  assert.equal(STICKER_BY_ID.get("en-gargoyle")?.country, "FR");
});

test("Current profile rewards keep earned and placed stickers distinct", () => {
  const dec2026 = new Date(2026, 11, 14);
  const pages = new Set(albumPages("zh").slice(0, 2).map(page => page.id));
  const starterStickers = albumStickers("zh").filter(sticker => pages.has(sticker.page)).map(sticker => sticker.id);
  const saved = {
    version: 5,
    tracks: {zh: {stars: 350, stats: {totalSolved: 150, bestStreak: 15, roundsCompleted: 12, lagoonSolved: 25}}},
    stickers: {
      unlocked: [...starterStickers, "dinosaur"],
      placed: [...starterStickers.slice(1), "dinosaur"],
    },
  };
  const rewards = normalizeRewards(saved, dec2026);
  assert.equal(rewards.version, 5);
  assert.equal(rewards.tracks.zh.stars, 350);
  assert.equal(rewards.tracks.en.stars, 0);
  assert.equal(rewards.tracks.christmas.stars, 0);
  assert.equal(starterStickers.length, 12);
  assert.deepEqual(rewards.stickers.unlocked, starterStickers);
  assert.deepEqual(rewards.stickers.placed, starterStickers.slice(1));
});

test("Earlier reward layouts are not imported directly into v5 normalizer", () => {
  const now = new Date(2026, 11, 14);
  const fresh = normalizeRewards(null, now);
  assert.deepEqual(normalizeRewards({version: 2, stars: 350, unlocked: ["rainbow"]}, now), fresh);
  assert.deepEqual(normalizeRewards({version: 3, tracks: {zh: {stars: 350}}, unlocked: ["rainbow"]}, now), fresh);
  assert.deepEqual(normalizeRewards({version: 4, tracks: {zh: {stars: 350}}, unlocked: ["rainbow"]}, now), fresh);
});

test("Quanzhou ignores existing totals and shares scene progress across both languages", () => {
  const now = new Date(2026, 11, 15);
  const legacyTrack = {stars: 9000, stats: {totalSolved: 3000, bestStreak: 50, roundsCompleted: 60, subSolved: 1000}};
  const rewards = normalizeRewards({
    version: 5,
    tracks: {zh: legacyTrack, en: legacyTrack, christmas: {...legacyTrack, year: 2026}},
    stickers: {unlocked: ["rainbow"], placed: ["rainbow"]},
  }, now);
  recordAnswer(rewards, {language: "en", scene: "lagoon", earned: 100, op: "-", streak: 15, now});
  recordRoundCompleted(rewards, {language: "zh", now});

  assert.ok(rewards.stickers.placed.includes("rainbow"));
  for (const item of albumStickers("quanzhou")) {
    assert.equal(stickerState(item, rewards), "locked");
    assert.equal(stickerProgress(item, rewards, now).current, 0);
  }

  const kaiyuan = STICKER_BY_ID.get("quanzhou-kaiyuan");
  recordAnswer(rewards, {scene: "quanzhou", earned: 6, streak: 15, sceneStreak: 1, now});
  assert.equal(stickerState(kaiyuan, rewards), "locked");
  const {newlyEarned} = recordAnswer(rewards, {language: "en", scene: "quanzhou", earned: 6, streak: 16, sceneStreak: 2, now});
  assert.deepEqual(newlyEarned, [kaiyuan.id]);
  assert.equal(rewards.tracks.quanzhou.stats.bestStreak, 2);
  assert.equal(rewards.tracks.quanzhou.stats.totalSolved, 2);
  assert.equal(rewards.tracks.zh.stars, 9006);
  assert.equal(rewards.tracks.en.stars, 9106);
  assert.equal(rewards.tracks.christmas.stars, 9106);
});

test("All Quanzhou stickers are earnable and their collection persists across years", () => {
  const now = new Date(2027, 11, 15);
  const rewards = normalizeRewards(null, now);
  const earned = [];
  for (let round = 0; round < 6; round++) {
    for (let question = 1; question <= 15; question++) {
      const result = recordAnswer(rewards, {scene: "quanzhou", earned: 2, op: "-", streak: question, now});
      earned.push(...result.newlyEarned);
    }
    const result = recordRoundCompleted(rewards, {answeredInQuanzhou: true, now});
    earned.push(...result.newlyEarned);
  }
  const ids = albumStickers("quanzhou").map(item => item.id);
  assert.deepEqual(earned.filter(id => ids.includes(id)).sort(), [...ids].sort());
  rewards.stickers.placed.push("quanzhou-kaiyuan");

  const reloaded = normalizeRewards(JSON.parse(JSON.stringify(rewards)), new Date(2028, 0, 1));
  assert.equal(reloaded.tracks.quanzhou.stars, 180);
  assert.equal(reloaded.tracks.quanzhou.stats.roundsCompleted, 6);
  assert.equal(stickerState(STICKER_BY_ID.get("quanzhou-kaiyuan"), reloaded), "placed");
  assert.equal(unplacedStickerIds(reloaded, "quanzhou").length, 11);
});

test("Mandarin and English scoring are strictly isolated, even during December", () => {
  const dec2026 = new Date(2026, 11, 14);
  const rewards = normalizeRewards({}, dec2026);

  // Answer in Mandarin during December: ONLY zh track increments, never en or christmas.
  const zhRes = recordAnswer(rewards, {
    language: "zh",
    earned: 12,
    scene: "lagoon",
    op: "-",
    streak: 3,
    now: dec2026,
  });
  assert.equal(rewards.tracks.zh.stars, 12);
  assert.equal(rewards.tracks.zh.stats.subSolved, 1);
  assert.equal(rewards.tracks.en.stars, 0);
  assert.equal(rewards.tracks.christmas.stars, 0);
  assert.ok(zhRes.newlyEarned.includes("rainbow"));
  assert.ok(zhRes.newlyEarned.includes("wand"));
  assert.ok(!zhRes.newlyEarned.some(id => STICKER_BY_ID.get(id)?.album !== "zh"));

  // Answer in English during November (non-December): ONLY en track increments, never zh or christmas.
  const nov2026 = new Date(2026, 10, 20);
  assert.equal(isDecember(nov2026), false);
  const enNov = recordAnswer(rewards, {
    language: "en",
    earned: 100,
    scene: "meadow",
    op: "+",
    streak: 12,
    now: nov2026,
  });
  assert.equal(rewards.tracks.zh.stars, 12);
  assert.equal(rewards.tracks.en.stars, 100);
  assert.equal(rewards.tracks.christmas.stars, 0);
  assert.ok(enNov.newlyEarned.includes("en-eiffel")); // 100 EN stars
  assert.ok(enNov.newlyEarned.includes("en-sagrada")); // 12 EN streak
  assert.ok(!enNov.newlyEarned.some(id => STICKER_BY_ID.get(id)?.album === "christmas"));
});

test("Christmas stickers unlock ONLY in December English mode and unfinished progress resets across years", () => {
  const dec2026 = new Date(2026, 11, 15);
  assert.equal(isDecember(dec2026), true);
  const rewards = normalizeRewards({}, dec2026);

  // English answer in Dec 2026 earns both EN and Christmas progress.
  const res1 = recordAnswer(rewards, {
    language: "en",
    earned: 100,
    scene: "meadow",
    op: "-",
    streak: 10,
    now: dec2026,
  });
  assert.equal(rewards.tracks.en.stars, 100);
  assert.equal(rewards.tracks.christmas.stars, 100);
  assert.ok(res1.newlyEarned.includes("en-eiffel")); // 100 EN stars
  assert.ok(res1.newlyEarned.includes("xmas-tree")); // 80 Dec EN stars
  assert.ok(res1.newlyEarned.includes("xmas-reindeer")); // 10 Dec EN streak
  assert.ok(!rewards.stickers.unlocked.includes("xmas-santa")); // needs 160 Dec EN stars

  // Stick xmas-tree into the album.
  rewards.stickers.placed.push("xmas-tree");

  // Completing 6 English rounds in Dec 2026 unlocks Snowman (6 Dec rounds), while Canal House needs 8.
  for (let i = 0; i < 6; i++) {
    recordRoundCompleted(rewards, {language: "en", now: dec2026});
  }
  assert.ok(rewards.stickers.unlocked.includes("xmas-snowman"));
  assert.ok(!rewards.stickers.unlocked.includes("en-canalhouse"));

  // Roll over to next year (2027-01-02): unfinished Christmas progress resets to 0!
  const jan2027 = new Date(2027, 0, 2);
  const resetHappened = syncSeasonalProgress(rewards, jan2027);
  assert.equal(resetHappened, true);
  assert.equal(rewards.tracks.christmas.year, 2027);
  assert.equal(rewards.tracks.christmas.stars, 0);
  assert.equal(rewards.tracks.christmas.stats.totalSolved, 0);
  assert.equal(rewards.tracks.christmas.stats.bestStreak, 0);
  assert.equal(rewards.tracks.christmas.stats.roundsCompleted, 0);

  // Already-earned Christmas stickers stay preserved; unearned Santa starts back at 0/160.
  assert.ok(rewards.stickers.placed.includes("xmas-tree"));
  assert.ok(rewards.stickers.unlocked.includes("xmas-reindeer"));
  assert.equal(stickerProgress(STICKER_BY_ID.get("xmas-santa"), rewards, jan2027).current, 0);

  // English progress from 2026 is permanent and unaffected by new year.
  assert.equal(rewards.tracks.en.stars, 100);

  // In Dec 2027, earning 80 stars is NOT enough for Santa (needs 160 fresh stars in 2027).
  const dec2027 = new Date(2027, 11, 5);
  recordAnswer(rewards, {language: "en", earned: 80, streak: 1, now: dec2027});
  assert.equal(rewards.tracks.christmas.stars, 80);
  assert.ok(!rewards.stickers.unlocked.includes("xmas-santa"));

  // Another 80 stars in Dec 2027 reaches 160 and unlocks Santa!
  const res2027 = recordAnswer(rewards, {language: "en", earned: 80, streak: 2, now: dec2027});
  assert.equal(rewards.tracks.christmas.stars, 160);
  assert.ok(res2027.newlyEarned.includes("xmas-santa"));
});

test("Default album selection and unplaced counters work across languages", () => {
  const dec2026 = new Date(2026, 11, 14);
  const rewards = normalizeRewards({}, dec2026);
  assert.equal(defaultAlbumForLanguage("zh", rewards), "zh");
  assert.equal(defaultAlbumForLanguage("en", rewards), "en");

  // Earning 80 EN stars in December unlocks xmas-tree (80) but not en-eiffel (100).
  recordAnswer(rewards, {language: "en", earned: 80, streak: 1, now: dec2026});
  assert.equal(unplacedStickerIds(rewards, "en").length, 0);
  assert.equal(unplacedStickerIds(rewards, "christmas").length, 1);
  assert.equal(defaultAlbumForLanguage("en", rewards), "christmas");
  assert.equal(defaultAlbumForLanguage("zh", rewards), "christmas");
});
