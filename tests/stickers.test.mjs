import test from "node:test";
import assert from "node:assert/strict";
import {
  ALBUMS,
  ORIGINAL_STICKER_IDS,
  STICKER_PAGES,
  STICKERS,
  STICKER_BY_ID,
  isDecember,
  albumPages,
  albumStickers,
  albumSpreads,
  syncSeasonalProgress,
  stickerProgress,
  unplacedStickerIds,
  defaultAlbumForLanguage,
  recordAnswer,
  recordRoundCompleted,
  normalizeRewards,
  stickerSvgMarkup,
} from "../resources/stickers/catalog.js";

test("Catalog structure has 8 ZH pages, 4 EN pages, and 2 Christmas pages (84 stickers total)", () => {
  assert.equal(ALBUMS.length, 3);
  assert.equal(albumPages("zh").length, 8);
  assert.equal(albumPages("en").length, 4);
  assert.equal(albumPages("christmas").length, 2);
  assert.equal(STICKER_PAGES.length, 14);

  assert.equal(albumStickers("zh").length, 48);
  assert.equal(albumStickers("en").length, 24);
  assert.equal(albumStickers("christmas").length, 12);
  assert.equal(STICKERS.length, 84);

  assert.equal(albumSpreads("zh").length, 4);
  assert.equal(albumSpreads("en").length, 2);
  assert.equal(albumSpreads("christmas").length, 1);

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

test("All 72 new stickers have high thresholds and start locked for typical existing players", () => {
  const dec2026 = new Date(2026, 11, 14);
  // A veteran player who already finished original Pages 1-2 with 350 stars, 12 rounds, 15 streak, 150 solved, 25 lagoon.
  const veteranV2 = {
    version: 2,
    stars: 350,
    unlocked: [...ORIGINAL_STICKER_IDS, "dinosaur"],
    placed: [...ORIGINAL_STICKER_IDS],
    stats: {totalSolved: 150, bestStreak: 15, roundsCompleted: 12, lagoonSolved: 25},
  };
  const migrated = normalizeRewards(veteranV2, dec2026);
  assert.equal(migrated.version, 4);
  assert.equal(migrated.tracks.zh.stars, 350);
  assert.equal(migrated.tracks.en.stars, 0);
  assert.equal(migrated.tracks.christmas.stars, 0);

  // Original 12 stickers remain unlocked & placed; ALL 72 new stickers remain strictly locked!
  assert.equal(migrated.unlocked.length, 12);
  assert.equal(migrated.placed.length, 12);
  assert.ok(migrated.unlocked.every(id => ORIGINAL_STICKER_IDS.has(id)));
  assert.deepEqual(migrated.legacyUnlocked, ["dinosaur"]);

  // Upgrading from early v3 save strips prematurely unlocked new stickers back to locked.
  const earlyV3 = {
    version: 3,
    tracks: {
      zh: {stars: 260, stats: {totalSolved: 80, bestStreak: 10, roundsCompleted: 8, lagoonSolved: 12}},
      en: {stars: 15, stats: {totalSolved: 6, bestStreak: 3, roundsCompleted: 1}},
      christmas: {year: 2026, stars: 15, stats: {totalSolved: 6, bestStreak: 3, roundsCompleted: 1}},
    },
    unlocked: ["rainbow", "bird", "zh-panda", "zh-fawn", "en-eiffel", "xmas-tree"],
    placed: ["rainbow", "zh-panda", "en-eiffel", "xmas-tree"],
  };
  const upgraded = normalizeRewards(earlyV3, dec2026);
  assert.equal(upgraded.version, 4);
  assert.equal(upgraded.tracks.en.stars, 0);
  assert.equal(upgraded.tracks.christmas.stars, 0);
  assert.ok(upgraded.unlocked.every(id => ORIGINAL_STICKER_IDS.has(id)));
  assert.ok(upgraded.placed.every(id => ORIGINAL_STICKER_IDS.has(id)));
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
  assert.ok(!rewards.unlocked.includes("xmas-santa")); // needs 160 Dec EN stars

  // Stick xmas-tree into the album.
  rewards.placed.push("xmas-tree");

  // Completing 6 English rounds in Dec 2026 unlocks Snowman (6 Dec rounds), while Canal House needs 8.
  for (let i = 0; i < 6; i++) {
    recordRoundCompleted(rewards, {language: "en", now: dec2026});
  }
  assert.ok(rewards.unlocked.includes("xmas-snowman"));
  assert.ok(!rewards.unlocked.includes("en-canalhouse"));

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
  assert.ok(rewards.placed.includes("xmas-tree"));
  assert.ok(rewards.unlocked.includes("xmas-reindeer"));
  assert.equal(stickerProgress(STICKER_BY_ID.get("xmas-santa"), rewards, jan2027).current, 0);

  // English progress from 2026 is permanent and unaffected by new year.
  assert.equal(rewards.tracks.en.stars, 100);

  // In Dec 2027, earning 80 stars is NOT enough for Santa (needs 160 fresh stars in 2027).
  const dec2027 = new Date(2027, 11, 5);
  recordAnswer(rewards, {language: "en", earned: 80, streak: 1, now: dec2027});
  assert.equal(rewards.tracks.christmas.stars, 80);
  assert.ok(!rewards.unlocked.includes("xmas-santa"));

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
