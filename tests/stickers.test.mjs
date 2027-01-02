import test from "node:test";
import assert from "node:assert/strict";
import {evaluateQuickBonus} from "../resources/bonus.js";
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

test("Quanzhou ignores other albums' totals and shares progress across languages", () => {
  const now = new Date(2026, 11, 15);
  const legacyTrack = {stars: 9000, stats: {totalSolved: 3000, bestStreak: 50, roundsCompleted: 60, subSolved: 1000}};
  const rewards = normalizeRewards({
    version: 5,
    tracks: {zh: legacyTrack, en: legacyTrack, christmas: {...legacyTrack, year: 2026}},
    stickers: {unlocked: ["rainbow"], placed: ["rainbow"]},
  }, now);
  recordAnswer(rewards, {language: "en", scene: "lagoon", earned: 100, op: "-", streak: 15, now});
  recordRoundCompleted(rewards, {language: "zh", scenes: ["lagoon"], now});

  assert.ok(rewards.stickers.placed.includes("rainbow"));
  for (const item of albumStickers("quanzhou")) {
    assert.equal(stickerState(item, rewards), "locked");
    assert.equal(stickerProgress(item, rewards, now).current, 0);
  }

  const soup = STICKER_BY_ID.get("quanzhou-mianxianhu");
  for (let question = 1; question <= 17; question++) {
    recordAnswer(rewards, {scene: "quanzhou", earned: 2, streak: 30, sceneStreak: question, now});
  }
  recordRoundCompleted(rewards, {scenes: ["quanzhou"], now});
  for (let question = 1; question <= 17; question++) {
    recordAnswer(rewards, {language: "en", scene: "quanzhou", earned: 2, streak: 30, sceneStreak: question, now});
  }
  assert.equal(stickerProgress(soup, rewards, now).remaining, 1);
  assert.equal(stickerState(soup, rewards), "locked");
  const {newlyEarned} = recordAnswer(rewards, {
    language: "en", scene: "quanzhou", earned: 2, streak: 31, sceneStreak: 18, now,
  });
  assert.ok(newlyEarned.includes(soup.id));
  assert.equal(stickerState(soup, rewards), "ready");
  assert.equal(rewards.sceneTracks.quanzhou.stats.roundsCompleted, 1);
  assert.equal(rewards.sceneTracks.quanzhou.stats.bestStreak, 18);
  assert.equal(rewards.sceneTracks.quanzhou.stats.totalSolved, 35);
  assert.equal(rewards.tracks.zh.stars, 9034);
  assert.equal(rewards.tracks.en.stars, 9136);
  assert.equal(rewards.tracks.christmas.stars, 9136);
});

test("A Quanzhou answer can unlock several goals in a round that already earned a sticker", () => {
  const now = new Date(2027, 0, 2);
  const rewards = normalizeRewards(null, now);
  const bridge = STICKER_BY_ID.get("quanzhou-luoyang-bridge");

  for (let question = 1; question <= 39; question++) {
    recordAnswer(rewards, {scene: "quanzhou", earned: 2, op: "-", sceneStreak: 2, now});
  }
  assert.equal(stickerState(STICKER_BY_ID.get("quanzhou-mianxianhu"), rewards), "ready");
  assert.equal(stickerState(bridge, rewards), "locked");
  assert.match(bridge.hint(1, "zh"), /再答对 1 道减法题/);

  const {newlyEarned} = recordAnswer(rewards, {scene: "quanzhou", earned: 2, op: "-", now});
  assert.deepEqual(newlyEarned.filter(id => id.startsWith("quanzhou-")), ["quanzhou-kaiyuan", bridge.id]);
  assert.equal(stickerState(bridge, rewards), "ready");
  assert.equal(rewards.sceneTracks.quanzhou.stats.roundsCompleted, 0);
});

test("Tusun Jelly unlocks after 15 correct Quanzhou subtractions from a teen to a single digit", () => {
  const now = new Date(2027, 0, 2);
  const jelly = STICKER_BY_ID.get("quanzhou-tusun-jelly");
  const rewards = normalizeRewards({
    version: 5,
    sceneTracks: {quanzhou: {stats: {totalSolved: 6, zeroOperandSolved: 6}}},
  }, now);

  assert.equal(stickerState(jelly, rewards), "locked");
  assert.match(jelly.hint(15, "zh"), /答对 15 道从十几减到个位数的题/);
  assert.match(jelly.hint(1, "en"), /1 more time in Quanzhou.*in Explorer/);
  for (const fact of [
    {op: "-", a: 10, b: 4},
    {op: "-", a: 14, b: 4},
    {op: "-", a: 14, b: 3},
    {op: "+", a: 4, b: 9},
    {op: "-", a: 1, b: 0},
  ]) {
    recordAnswer(rewards, {scene: "quanzhou", ...fact, now});
  }
  recordAnswer(rewards, {scene: "meadow", op: "-", a: 14, b: 6, now});
  assert.equal(stickerProgress(jelly, rewards, now).current, 0);

  for (let question = 0; question < 14; question++) {
    recordAnswer(rewards, {scene: "quanzhou", op: "-", a: 14, b: 5, now});
  }
  const saved = normalizeRewards(JSON.parse(JSON.stringify(rewards)), now);
  assert.equal(stickerProgress(jelly, saved, now).remaining, 1);
  assert.equal(stickerState(jelly, saved), "locked");
  const next = recordAnswer(saved, {language: "en", scene: "quanzhou", op: "-", a: 14, b: 6, now});
  assert.ok(next.newlyEarned.includes(jelly.id));
  assert.equal(stickerState(jelly, saved), "ready");
});

test("Quanzhou answer rewards coexist with English and Christmas round rewards", () => {
  const now = new Date(2027, 11, 15);
  const rewards = normalizeRewards({
    version: 5,
    tracks: {
      en: {stars: 98, stats: {roundsCompleted: 7}},
      christmas: {year: 2027, stars: 78, stats: {roundsCompleted: 5}},
      quanzhou: {stars: 68, stats: {totalSolved: 34, subSolved: 12}},
    },
  }, now);
  const answer = recordAnswer(rewards, {language: "en", scene: "quanzhou", earned: 2, now});
  assert.deepEqual(answer.newlyEarned, ["en-eiffel", "xmas-tree", "quanzhou-mianxianhu"]);
  const round = recordRoundCompleted(rewards, {language: "en", scenes: ["quanzhou"], now});
  assert.deepEqual(round.newlyEarned, ["en-canalhouse", "xmas-snowman"]);
});

test("Arithmetic goals use the same rules and separate totals across scenes", () => {
  const now = new Date(2027, 0, 2);
  const temple = STICKER_BY_ID.get("quanzhou-confucius-temple");
  const duck = STICKER_BY_ID.get("quanzhou-ginger-duck");
  const rewards = normalizeRewards({
    version: 5,
    tracks: {quanzhou: {stats: {overTenAddSolved: 24, teenSubSolved: 34}}},
  }, now);

  recordAnswer(rewards, {scene: "quanzhou", op: "+", a: 6, b: 4, now});
  recordAnswer(rewards, {scene: "quanzhou", op: "-", a: 10, b: 4, now});
  recordAnswer(rewards, {scene: "quanzhou", op: "-", a: 20, b: 4, now});
  for (const scene of ["meadow", "lagoon"]) {
    recordAnswer(rewards, {scene, op: "+", a: 8, b: 5, now});
    recordAnswer(rewards, {scene, op: "-", a: 14, b: 6, now});
    recordAnswer(rewards, {scene, op: "-", a: 1, b: 0, now});
  }
  recordRoundCompleted(rewards, {scenes: ["meadow", "lagoon", "meadow", "quanzhou"], now});
  assert.equal(stickerProgress(temple, rewards, now).remaining, 1);
  assert.equal(stickerProgress(duck, rewards, now).remaining, 1);

  const addition = recordAnswer(rewards, {scene: "quanzhou", op: "+", a: 8, b: 3, now});
  assert.deepEqual(addition.newlyEarned, [temple.id]);
  const reloaded = normalizeRewards(JSON.parse(JSON.stringify(rewards)), now);
  for (const scene of ["meadow", "lagoon"]) {
    const {stats} = reloaded.sceneTracks[scene];
    assert.equal(stats.zeroOperandSolved, 1);
    assert.equal(stats.overTenAddSolved, 1);
    assert.equal(stats.teenSubSolved, 1);
    assert.equal(stats.roundsCompleted, 1);
  }
  assert.equal(reloaded.sceneTracks.quanzhou.stats.zeroOperandSolved, 0);
  const subtraction = recordAnswer(reloaded, {scene: "quanzhou", op: "-", a: 11, b: 6, now});
  assert.deepEqual(subtraction.newlyEarned, [duck.id]);
});

test("Quanzhou keeps unlocked and placed stickers earned under the old goals", () => {
  const now = new Date(2027, 0, 2);
  const temple = STICKER_BY_ID.get("quanzhou-confucius-temple");
  const jelly = STICKER_BY_ID.get("quanzhou-tusun-jelly");
  const alreadyEarned = ["quanzhou-kaiyuan", temple.id, jelly.id];
  const alreadyPlaced = ["quanzhou-kaiyuan", jelly.id];
  const rewards = normalizeRewards({
    version: 5,
    tracks: {quanzhou: {stars: 12, stats: {totalSolved: 6, subSolved: 4, roundsCompleted: 6, zeroOperandSolved: 6}}},
    stickers: {unlocked: alreadyEarned, placed: alreadyPlaced},
  }, now);

  assert.deepEqual(rewards.stickers.unlocked, alreadyEarned);
  assert.deepEqual(rewards.stickers.placed, alreadyPlaced);
  assert.equal(stickerProgress(temple, rewards, now).met, false);
  assert.equal(stickerProgress(jelly, rewards, now).met, false);
  assert.equal(stickerState(temple, rewards), "ready");
  assert.equal(stickerState(jelly, rewards), "placed");
});

test("A saved profile makes all previously met Quanzhou goals available on load", () => {
  const now = new Date(2027, 0, 2);
  const rewards = normalizeRewards({
    version: 5,
    sceneTracks: {quanzhou: {stars: 80, stats: {totalSolved: 40, subSolved: 40}}},
    stickers: {
      unlocked: ["quanzhou-mianxianhu"],
      placed: ["quanzhou-mianxianhu"],
      quanzhouClaimAnswers: 2,
    },
  }, now);

  assert.deepEqual(unplacedStickerIds(rewards, "quanzhou"), ["quanzhou-kaiyuan", "quanzhou-luoyang-bridge"]);
  assert.deepEqual(rewards.stickers.placed, ["quanzhou-mianxianhu"]);
});

test("The Quanzhou collection can be completed and persists across years", () => {
  const now = new Date(2027, 11, 15);
  const rewards = normalizeRewards(null, now);
  const items = albumStickers("quanzhou");
  for (const languageIndex of [0, 1]) {
    const goals = items.map(item => item.goalText[languageIndex]);
    assert.ok(goals.every(Boolean));
    assert.equal(new Set(goals).size, items.length);
  }

  for (let question = 1; question <= 64; question++) {
    recordAnswer(rewards, {
      scene: "quanzhou", earned: 2, op: question % 2 ? "+" : "-", a: 1, b: question % 8 === 7 ? 0 : 1, now,
    });
  }
  recordRoundCompleted(rewards, {scenes: ["quanzhou"], now});
  rewards.stickers.placed.push("quanzhou-mianxianhu");

  const nextYear = new Date(2028, 0, 1);
  const reloaded = normalizeRewards(JSON.parse(JSON.stringify(rewards)), nextYear);
  assert.equal(reloaded.sceneTracks.quanzhou.stars, 128);
  assert.equal(stickerState(STICKER_BY_ID.get("quanzhou-mianxianhu"), reloaded), "placed");
  assert.deepEqual(unplacedStickerIds(reloaded, "quanzhou"), ["quanzhou-kaiyuan"]);

  for (let question = 1; question <= 170; question++) {
    const fact = question % 2 ? {op: "+", a: 8, b: 5} : {op: "-", a: 14, b: 5};
    recordAnswer(reloaded, {scene: "quanzhou", earned: 4, bonusTier: "lightning", ...fact, now: nextYear});
  }
  assert.deepEqual(
    unplacedStickerIds(reloaded, "quanzhou").sort(),
    items.map(item => item.id).filter(id => id !== "quanzhou-mianxianhu").sort(),
  );
});

test("Quanzhou speed goals unlock on the matching voice bonuses", () => {
  const now = new Date(2027, 0, 2);
  const mosque = STICKER_BY_ID.get("quanzhou-qingjing-mosque");
  const statue = STICKER_BY_ID.get("quanzhou-laojun-rock");
  const rewards = normalizeRewards({
    version: 5,
    tracks: {quanzhou: {stars: 170, stats: {
      totalSolved: 49, subSolved: 24, quickSolved: 39, lightningSolved: 39,
    }}},
    stickers: {
      unlocked: ["quanzhou-mianxianhu", "quanzhou-kaiyuan", "quanzhou-tusun-jelly", "quanzhou-flower-wreath"],
    },
  }, now);
  const quanzhouAnswer = ({usedAsr = true, firstTry = true, responseMs, scene = "quanzhou"}) => {
    const {tier, totalStars} = evaluateQuickBonus({usedAsr, firstTry, responseMs});
    return recordAnswer(rewards, {scene, earned: totalStars, bonusTier: tier, op: "-", now});
  };

  quanzhouAnswer({usedAsr: false, responseMs: 1000});
  quanzhouAnswer({firstTry: false, responseMs: 1000});
  quanzhouAnswer({scene: "meadow", responseMs: 1000});
  assert.equal(stickerProgress(mosque, rewards, now).current, 39);
  assert.equal(stickerProgress(statue, rewards, now).current, 39);

  quanzhouAnswer({responseMs: 2800});
  assert.equal(stickerState(mosque, rewards), "ready");
  assert.equal(stickerProgress(statue, rewards, now).current, 39);
  for (let answer = 0; answer < 5; answer++) quanzhouAnswer({responseMs: 1000});
  assert.equal(stickerState(statue, rewards), "locked");
  const {newlyEarned} = quanzhouAnswer({responseMs: 1000});
  assert.ok(newlyEarned.includes(statue.id));
  assert.equal(stickerState(statue, rewards), "ready");
});

test("A dependent Quanzhou goal starts at zero when the second prerequisite is earned", () => {
  const now = new Date(2027, 0, 2);
  const soup = STICKER_BY_ID.get("quanzhou-four-fruit-soup");
  const saved = {
    version: 5,
    tracks: {quanzhou: {stars: 500, stats: {totalSolved: 100, subSolved: 76, crossTenSubSolved: 14}}},
    stickers: {
      unlocked: ["quanzhou-mianxianhu", "quanzhou-kaiyuan", "quanzhou-flower-wreath"],
    },
  };
  const rewards = normalizeRewards(saved, now);
  assert.ok(rewards.stickers.unlocked.includes("quanzhou-flower-wreath"));
  assert.equal(stickerProgress(soup, rewards, now).current, 0);
  assert.equal(stickerState(soup, rewards), "locked");

  const {newlyEarned} = recordAnswer(rewards, {scene: "quanzhou", op: "-", a: 14, b: 6, earned: 2, now});
  assert.ok(newlyEarned.includes("quanzhou-tusun-jelly"));
  assert.equal(stickerProgress(soup, rewards, now).current, 0);
  assert.equal(rewards.stickers.placed.length, 0);

  recordAnswer(rewards, {scene: "quanzhou", op: "+", earned: 2, now});
  const reloaded = normalizeRewards(JSON.parse(JSON.stringify(rewards)), now);
  assert.equal(stickerProgress(soup, reloaded, now).current, 2);
  recordAnswer(reloaded, {scene: "meadow", earned: 2, now});
  assert.equal(stickerProgress(soup, reloaded, now).current, 2);
  for (let question = 1; question <= 98; question++) {
    recordAnswer(reloaded, {language: "en", scene: "quanzhou", earned: 2, now});
  }
  assert.equal(stickerProgress(soup, reloaded, now).remaining, 2);
  assert.equal(stickerState(soup, reloaded), "locked");
  const finalAnswer = recordAnswer(reloaded, {language: "en", scene: "quanzhou", earned: 2, now});
  assert.ok(finalAnswer.newlyEarned.includes(soup.id));

  const existing = normalizeRewards({...saved, stickers: {unlocked: [soup.id], placed: [soup.id]}}, now);
  assert.equal(stickerState(soup, existing), "placed");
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
