// Christmas December-limited Sticker Book pack: 2 pages (12 pure-vector kawaii stickers).
// Progress accumulates ONLY during December in English mode, and resets each new calendar year.

const INK = "#3c354a";

export const XMAS_PAGES = [
  {
    id: "xmas-eve",
    album: "christmas",
    number: 1,
    title: ["Christmas Eve Magic", "圣诞夜奇迹"],
    subtitle: ["December English limited · Tree, Santa & pals", "12月英语限定 · 圣诞树、老人与小驯鹿"],
    accent: "#4aa674",
    tabBg: "#e3f6ea",
  },
  {
    id: "xmas-gifts",
    album: "christmas",
    number: 2,
    title: ["Winter Gift Box", "雪夜礼物盒"],
    subtitle: ["December English limited · Sleigh, cocoa & bells", "12月英语限定 · 雪橇、热可可与铃铛"],
    accent: "#e36474",
    tabBg: "#ffe7ea",
  },
];

function xmasStarSticker({id, page, name, target, tilt, enVerb, zhVerb, art}) {
  return {
    id,
    album: "christmas",
    page,
    name,
    kind: "stars",
    target,
    tilt,
    value: track => track.stars,
    progressText: (current, goal, lang, {isDecember} = {}) => isDecember
      ? `🎄 ${current}/${goal}`
      : (lang === "zh" ? "🎄 12月限定" : "🎄 Dec Only"),
    hint: (remaining, lang, {activeLanguage, isDecember} = {}) => {
      if (!isDecember) {
        return lang === "zh"
          ? `🎄 每年 12 月在英语模式下答题才能解锁（需 ${target} 颗圣诞星星，跨年不保留进度）！`
          : `🎄 Only earnable in English mode during December (${target} Christmas stars; resets each year)!`;
      }
      if (lang === "zh") {
        const prefix = activeLanguage !== "en" ? "12 月限定开放中！切换到英语模式，" : "12 月英语模式";
        return `🎄 ${prefix}再收集 ${remaining} 颗圣诞星星，就能${zhVerb}！（跨年进度清零）`;
      }
      const prefix = activeLanguage !== "en" ? "December is here! Switch to English mode and collect " : "Collect ";
      return `🎄 ${prefix}${remaining} more December English stars to ${enVerb}!`;
    },
    unlockedNote: [
      `December English Limited · Earned with ${target} Christmas stars!`,
      `12 月英语限定 · 收集 ${target} 颗圣诞星星达成！`,
    ],
    art,
  };
}

function xmasStatSticker({id, page, name, target, tilt, statKey, icon, enLabel, zhLabel, enHint, zhHint, unlockedNote, art}) {
  return {
    id,
    album: "christmas",
    page,
    name,
    kind: "special",
    target,
    tilt,
    value: track => track.stats[statKey],
    progressText: (current, goal, lang, {isDecember} = {}) => {
      if (!isDecember) return lang === "zh" ? "🎄 12月限定" : "🎄 Dec Only";
      return lang === "zh" ? `${icon} ${zhLabel} ${current}/${goal}` : `${icon} ${enLabel} ${current}/${goal}`;
    },
    hint: (remaining, lang, {activeLanguage, isDecember} = {}) => {
      if (!isDecember) {
        return lang === "zh"
          ? `🎄 每年 12 月在英语模式下${zhHint(target)}即可解锁（跨年不保留进度）！`
          : `🎄 Only earnable in English mode every December: ${enHint(target)} (resets each year)!`;
      }
      if (lang === "zh") {
        const prefix = activeLanguage !== "en" ? "12 月限定开放中！切换到英语模式，" : "12 月英语模式下，";
        return `🎄 ${prefix}${zhHint(remaining)}！`;
      }
      const prefix = activeLanguage !== "en" ? "December is here! In English mode, " : "In December English mode, ";
      return `🎄 ${prefix}${enHint(remaining)}!`;
    },
    unlockedNote,
    art,
  };
}

export const XMAS_STICKERS = [
  // ── Page 1: Christmas Eve Magic ──────────────────────────────────────
  xmasStarSticker({
    id: "xmas-tree",
    page: "xmas-eve",
    name: ["Christmas Tree", "亮灯圣诞树"],
    target: 80,
    tilt: -2.2,
    enVerb: "light up the Christmas Tree",
    zhVerb: "点亮闪闪发光的圣诞树",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="34" y="55" width="12" height="11" rx="2.5" fill="#c98e58"/>
        <path d="M16 57 40 31l24 26Z" fill="#59b879"/>
        <path d="M21 44 40 23l19 21Z" fill="#6ecc8a"/>
        <path d="M26 32 40 16l14 16Z" fill="#82db9a"/>
        <path d="m40 7 2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8Z" fill="#ffe066"/>
        <circle cx="29" cy="49" r="3.2" fill="#ff7388"/>
        <circle cx="50" cy="48" r="3.2" fill="#ffe066"/>
        <circle cx="33" cy="36" r="2.8" fill="#92d8f8"/>
        <circle cx="48" cy="37" r="2.8" fill="#ff9ec0"/>
      </g>
      <circle cx="36.5" cy="44" r="1.6" fill="${INK}"/>
      <circle cx="43.5" cy="44" r="1.6" fill="${INK}"/>
      <path d="M38 46.8q2 1.8 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="33.8" cy="46" rx="1.9" ry="1.1" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="46.2" cy="46" rx="1.9" ry="1.1" fill="#ff9eb8" opacity=".85"/>
    `,
  }),
  xmasStarSticker({
    id: "xmas-santa",
    page: "xmas-eve",
    name: ["Smiling Santa", "微笑圣诞老人"],
    target: 160,
    tilt: 2.1,
    enVerb: "welcome Smiling Santa",
    zhVerb: "迎来笑眯眯的圣诞老人",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 31c5-14 17-19 28-14 6 3 9 8 10 14Z" fill="#f06878"/>
        <circle cx="60" cy="29" r="4.5" fill="#fffdf8"/>
        <circle cx="40" cy="42" r="16" fill="#ffdec2"/>
        <path d="M22 45c0 12 8 20 18 20s18-8 18-20c-5 2-9 2-12-1-4 2-8 2-12 0-3 3-7 3-12 1Z" fill="#fffdf8"/>
        <rect x="20" y="28" width="40" height="8" rx="4" fill="#fffdf8"/>
        <path d="M31 46c3-3 7-2 9 0 2-2 6-3 9 0-2 4-6 5-9 3-3 2-7 1-9-3Z" fill="#fffdf8"/>
        <circle cx="40" cy="44" r="2.6" fill="#ff8ca2"/>
      </g>
      <circle cx="33.5" cy="40" r="2" fill="${INK}"/>
      <circle cx="46.5" cy="40" r="2" fill="${INK}"/>
      <circle cx="34.1" cy="39.4" r=".7" fill="#fff"/>
      <circle cx="47.1" cy="39.4" r=".7" fill="#fff"/>
      <ellipse cx="29.5" cy="43.5" rx="2.5" ry="1.4" fill="#ffa0bc" opacity=".85"/>
      <ellipse cx="50.5" cy="43.5" rx="2.5" ry="1.4" fill="#ffa0bc" opacity=".85"/>
    `,
  }),
  xmasStatSticker({
    id: "xmas-reindeer",
    page: "xmas-eve",
    name: ["Rudolph Reindeer", "红鼻小驯鹿"],
    target: 10,
    tilt: -2.0,
    statKey: "bestStreak",
    icon: "🦌",
    enLabel: "Dec Streak",
    zhLabel: "12月连对",
    enHint: () => "get a 10-answer streak to light Rudolph's red nose",
    zhHint: () => "连续答对 10 题，就能点亮红鼻小驯鹿",
    unlockedNote: ["December English Limited · 10-answer streak!", "12 月英语限定 · 连续答对 10 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M29 24c-4-7-8-10-10-8m3 4-4-6m7 2 1-5m25 13c4-7 8-10 10-8m-3 4 4-6m-7 2-1-5" fill="none" stroke="#9e6b46" stroke-width="2.6"/>
        <path d="M25 32c-7-3-10 1-8 5 2 4 7 2 10 0Zm30 0c7-3 10 1 8 5-2 4-7 2-10 0Z" fill="#dba06e"/>
        <ellipse cx="40" cy="56" rx="14" ry="10" fill="#dba06e"/>
        <rect x="26" y="48" width="28" height="7" rx="3.5" fill="#f06878"/>
        <path d="M46 54l4 10h-6l-2-10Z" fill="#63bd84"/>
        <ellipse cx="40" cy="37" rx="16" ry="13.5" fill="#dba06e"/>
        <ellipse cx="40" cy="42.5" rx="9" ry="5.5" fill="#fff2dc" stroke="none"/>
        <circle cx="40" cy="40.5" r="4.2" fill="#ff5e72"/>
      </g>
      <circle cx="33.5" cy="35.5" r="2.1" fill="${INK}"/>
      <circle cx="46.5" cy="35.5" r="2.1" fill="${INK}"/>
      <circle cx="34.2" cy="34.8" r=".8" fill="#fff"/>
      <circle cx="47.2" cy="34.8" r=".8" fill="#fff"/>
      <circle cx="41.4" cy="39.3" r="1.2" fill="#fff" opacity=".85"/>
      <path d="M37 45.5q3 2 6 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="29.5" cy="40" rx="2.4" ry="1.4" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="50.5" cy="40" rx="2.4" ry="1.4" fill="#ff9eb8" opacity=".8"/>
    `,
  }),
  xmasStarSticker({
    id: "xmas-gingerbread",
    page: "xmas-eve",
    name: ["Gingerbread Buddy", "糖霜姜饼人"],
    target: 260,
    tilt: 2.3,
    enVerb: "bake the Gingerbread Buddy",
    zhVerb: "烤出可爱的糖霜姜饼人",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M29 39c-10-1-15 2-14 7 1 5 7 5 14 4l-3 14c-1 4 5 6 8 2l6-8 6 8c3 4 9 2 8-2l-3-14c7 1 13 1 14-4 1-5-4-8-14-7Z" fill="#d9975b"/>
        <circle cx="40" cy="27" r="13.5" fill="#d9975b"/>
        <path d="M21 44q2-2 4 0m30 0q2-2 4 0m-30 16q2-2 4 0m14 0q2-2 4 0" fill="none" stroke="#fffdf8" stroke-width="2.2"/>
        <path d="M39 40c-5-4-9-2-7 2 2 2 5 1 7-1 2 2 5 3 7 1 2-4-2-6-7-2Z" fill="#ff6f80" stroke-width="1.6"/>
        <circle cx="40" cy="48" r="2.6" fill="#77cf8e"/>
        <circle cx="40" cy="55" r="2.6" fill="#ff84a3"/>
      </g>
      <circle cx="34.5" cy="25.5" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="25.5" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="24.9" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="24.9" r=".7" fill="#fff"/>
      <path d="M36.8 30q3.2 3 6.4 0" fill="none" stroke="#fffdf8" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="30.5" cy="29" rx="2.4" ry="1.4" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49.5" cy="29" rx="2.4" ry="1.4" fill="#ff9eb8" opacity=".85"/>
    `,
  }),
  xmasStatSticker({
    id: "xmas-snowman",
    page: "xmas-eve",
    name: ["Cozy Snowman", "红围巾小雪人"],
    target: 6,
    tilt: -1.9,
    statKey: "roundsCompleted",
    icon: "⛄",
    enLabel: "Dec Rounds",
    zhLabel: "12月冒险",
    enHint: remaining => `finish ${remaining} more English rounds to build the Cozy Snowman`,
    zhHint: remaining => `完成 ${remaining} 轮英语大冒险，就能堆出红围巾小雪人`,
    unlockedNote: ["December English Limited · 6 rounds finished!", "12 月英语限定 · 完成 6 轮英语大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M23 49 12 42m45 7 11-7" stroke="#9e6d4b" stroke-width="2.6"/>
        <circle cx="40" cy="52" r="16" fill="#fffdf9"/>
        <circle cx="40" cy="31" r="12.5" fill="#fffdf9"/>
        <rect x="27" y="19" width="26" height="4" rx="2" fill="#4f4961"/>
        <rect x="31" y="10" width="18" height="10" rx="2" fill="#4f4961"/>
        <rect x="31" y="16" width="18" height="3.2" fill="#ff6f80" stroke="none"/>
        <rect x="27" y="39" width="26" height="6" rx="3" fill="#ff6f80"/>
        <path d="M46 44l4 11h-6l-2-11Z" fill="#ff6f80"/>
        <path d="m40 31 9 2-9 2Z" fill="#ff9b4a"/>
        <circle cx="40" cy="51" r="2" fill="${INK}" stroke="none"/>
        <circle cx="40" cy="58" r="2" fill="${INK}" stroke="none"/>
      </g>
      <circle cx="34.5" cy="29.5" r="1.9" fill="${INK}"/>
      <circle cx="45.5" cy="29.5" r="1.9" fill="${INK}"/>
      <path d="M36.8 35.2q3.2 2.2 6.4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="31" cy="33.5" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49" cy="33.5" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
    `,
  }),
  xmasStarSticker({
    id: "xmas-wreath",
    page: "xmas-eve",
    name: ["Holiday Wreath", "冬青蝴蝶结花环"],
    target: 360,
    tilt: 2.0,
    enVerb: "hang the Holiday Wreath",
    zhVerb: "挂上冬青蝴蝶结花环",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="40" cy="41" r="21" fill="none" stroke="#5db87a" stroke-width="12"/>
        <circle cx="40" cy="41" r="21" fill="none" stroke="${INK}" stroke-width="2.1"/>
        <circle cx="40" cy="41" r="14.5" fill="#fffdf8" stroke="${INK}" stroke-width="2.1"/>
        <path d="M38 20c-8-7-15-4-12 3 3 4 9 2 12-1 3 3 9 5 12 1 3-7-4-10-12-3Z" fill="#ff687c"/>
        <path d="m36 22-4 10 5-2 3-8Zm8 0 4 10-5-2-3-8Z" fill="#ff687c"/>
        <circle cx="40" cy="20" r="3.2" fill="#ff8fa0"/>
        <circle cx="21" cy="37" r="2.8" fill="#ffe066"/>
        <circle cx="59" cy="37" r="2.8" fill="#ffe066"/>
        <circle cx="26" cy="56" r="2.8" fill="#ff687c"/>
        <circle cx="54" cy="56" r="2.8" fill="#ff687c"/>
        <circle cx="40" cy="61" r="3.4" fill="#ffe066"/>
      </g>
      <path d="m40 35 1.3 3.4 3.4 1.3-3.4 1.3-1.3 3.4-1.3-3.4-3.4-1.3 3.4-1.3Z" fill="#ffe066"/>
    `,
  }),

  // ── Page 2: Winter Gift Box ──────────────────────────────────────────
  xmasStarSticker({
    id: "xmas-sleigh",
    page: "xmas-gifts",
    name: ["Santa's Sleigh", "满载礼盒小雪橇"],
    target: 480,
    tilt: -2.1,
    enVerb: "pack Santa's Sleigh",
    zhVerb: "装满圣诞礼盒小雪橇",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="22" y="24" width="17" height="17" rx="3" fill="#ffe066"/>
        <path d="M30.5 24v17M22 32.5h17" stroke="#ff6f80" stroke-width="2.8"/>
        <rect x="37" y="29" width="15" height="14" rx="2.5" fill="#92d8f8"/>
        <path d="M44.5 29v14M37 36h15" stroke="#ff9ec0" stroke-width="2.4"/>
        <path d="M16 39c0 12 6 18 18 18h20c7 0 11-5 12-13-4 2-9 2-13-2H27c-4-4-7-5-11-3Z" fill="#f06878"/>
        <path d="M14 63h48c5 0 7-4 6-8" fill="none" stroke="#f0b84a" stroke-width="3.4"/>
        <path d="M25 57v6m24-6v6" stroke="#f0b84a" stroke-width="2.8"/>
      </g>
      <circle cx="34" cy="49" r="1.6" fill="${INK}"/>
      <circle cx="43" cy="49" r="1.6" fill="${INK}"/>
      <path d="M36.5 51.8q2 1.8 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="31" cy="51" rx="2" ry="1.1" fill="#ffc2d1"/>
      <ellipse cx="46" cy="51" rx="2" ry="1.1" fill="#ffc2d1"/>
    `,
  }),
  xmasStatSticker({
    id: "xmas-stocking",
    page: "xmas-gifts",
    name: ["Christmas Stocking", "糖果圣诞长袜"],
    target: 40,
    tilt: 2.3,
    statKey: "subSolved",
    icon: "🧦",
    enLabel: "Dec Minus",
    zhLabel: "12月减法",
    enHint: remaining => `solve ${remaining} more English subtraction equations to fill the Stocking`,
    zhHint: remaining => `再答对 ${remaining} 道英语减法题，就能装满糖果圣诞长袜`,
    unlockedNote: ["December English Limited · 40 subtractions!", "12 月英语限定 · 答对 40 道英语减法题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M47 26v-9c0-5 8-5 8 0" fill="none" stroke="#fffdf8" stroke-width="5.5"/>
        <path d="M47 26v-9c0-5 8-5 8 0" fill="none" stroke="#ff6b7c" stroke-width="2.4" stroke-dasharray="3 3"/>
        <rect x="24" y="17" width="14" height="12" rx="2" fill="#82db9a"/>
        <path d="M31 17v12" stroke="#ffe066" stroke-width="2.4"/>
        <path d="M26 29h24v21c0 9-6 15-16 15H24c-7 0-10-6-7-12 2-4 7-5 11-5V29Z" fill="#f06878"/>
        <path d="M21 53c-4 1-5 6-2 10 3 2 6 2 9 1-1-5-3-9-7-11Z" fill="#ffe066" stroke="none"/>
        <rect x="22" y="24" width="32" height="9" rx="4.5" fill="#fffdf8"/>
      </g>
      <circle cx="34.5" cy="43" r="1.9" fill="${INK}"/>
      <circle cx="43.5" cy="43" r="1.9" fill="${INK}"/>
      <path d="M37 46q2 2 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="31.5" cy="45.5" rx="2.1" ry="1.2" fill="#ffc2d1"/>
      <ellipse cx="46.5" cy="45.5" rx="2.1" ry="1.2" fill="#ffc2d1"/>
    `,
  }),
  xmasStarSticker({
    id: "xmas-cocoa",
    page: "xmas-gifts",
    name: ["Marshmallow Cocoa", "棉花糖热可可"],
    target: 600,
    tilt: -2.0,
    enVerb: "sip warm Marshmallow Cocoa",
    zhVerb: "捧起暖呼呼的棉花糖热可可",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M32 19c-2-4 2-6 0-9m12 8c-2-4 2-6 0-9" fill="none" stroke="#d5c6e3" stroke-width="2.2"/>
        <path d="M55 37c9 0 11 15 0 17" fill="none" stroke="#ff7a8a" stroke-width="5"/>
        <path d="M20 33h36v23c0 6-5 10-12 10H32c-7 0-12-4-12-10Z" fill="#ff7a8a"/>
        <ellipse cx="38" cy="33" rx="18" ry="5.5" fill="#8f5d47"/>
        <rect x="25" y="25" width="11" height="9" rx="3.5" fill="#fffdf8"/>
        <rect x="38" y="24" width="12" height="10" rx="3.5" fill="#fffdf8"/>
        <path d="M21 56h34" stroke="#ffe066" stroke-width="3"/>
      </g>
      <circle cx="33" cy="46.5" r="2" fill="${INK}"/>
      <circle cx="43" cy="46.5" r="2" fill="${INK}"/>
      <circle cx="33.6" cy="45.9" r=".7" fill="#fff"/>
      <circle cx="43.6" cy="45.9" r=".7" fill="#fff"/>
      <path d="M35.5 50q2.5 2.4 5 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="29.5" cy="49.5" rx="2.4" ry="1.3" fill="#ffc4d2"/>
      <ellipse cx="46.5" cy="49.5" rx="2.4" ry="1.3" fill="#ffc4d2"/>
      <circle cx="42" cy="29" r="1.1" fill="${INK}"/>
      <circle cx="46" cy="29" r="1.1" fill="${INK}"/>
    `,
  }),
  xmasStatSticker({
    id: "xmas-snowglobe",
    page: "xmas-gifts",
    name: ["Magic Snow Globe", "飘雪水晶球"],
    target: 18,
    tilt: 1.9,
    statKey: "bestStreak",
    icon: "🔮",
    enLabel: "Dec Streak",
    zhLabel: "12月连对",
    enHint: () => "get an 18-answer streak to shake the Magic Snow Globe",
    zhHint: () => "连续答对 18 题，就能摇动飘雪水晶球",
    unlockedNote: ["December English Limited · 18-answer streak!", "12 月英语限定 · 连续答对 18 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="40" cy="36" r="22" fill="#d4f1ff"/>
        <path d="M22 47c7-4 29-4 36 0-5 7-11 11-18 11s-13-4-18-11Z" fill="#fffdf9" stroke="none"/>
        <path d="M29 45 40 25l11 20Z" fill="#63bd84"/>
        <path d="m40 20 1.4 3 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5Z" fill="#ffe066" stroke-width="1.4"/>
        <circle cx="40" cy="36" r="22" fill="none"/>
        <path d="M24 55h32l4 10H20Z" fill="#e86f80"/>
        <rect x="27" y="58" width="26" height="4" rx="2" fill="#ffe066"/>
        <circle cx="28" cy="28" r="2" fill="#fff" stroke="none"/>
        <circle cx="52" cy="29" r="2.2" fill="#fff" stroke="none"/>
        <circle cx="26" cy="39" r="1.8" fill="#fff" stroke="none"/>
        <circle cx="54" cy="40" r="1.8" fill="#fff" stroke="none"/>
      </g>
      <circle cx="37.5" cy="38.5" r="1.3" fill="${INK}"/>
      <circle cx="42.5" cy="38.5" r="1.3" fill="${INK}"/>
      <path d="M38.8 41q1.2 1.2 2.4 0" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
    `,
  }),
  xmasStarSticker({
    id: "xmas-bells",
    page: "xmas-gifts",
    name: ["Jingle Bells", "金色圣诞双铃铛"],
    target: 750,
    tilt: -2.2,
    enVerb: "ring the Golden Jingle Bells",
    zhVerb: "摇响金色圣诞双铃铛",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M26 27c-8 7-11 16-11 24l24 5c4-8 5-17 1-25Z" fill="#ffe066"/>
        <path d="M54 27c8 7 11 16 11 24l-24 5c-4-8-5-17-1-25Z" fill="#ffd24d"/>
        <circle cx="24" cy="56" r="4" fill="#e8a435"/>
        <circle cx="56" cy="56" r="4" fill="#e8a435"/>
        <path d="M31 23c-7-7-14-3-10 3 3 4 9 2 11-1m17-2c7-7 14-3 10 3-3 4-9 2-11-1" fill="#68c482"/>
        <path d="M39 22c-6-6-12-3-9 2 2 3 7 2 9-1 2 3 7 4 9 1 3-5-3-8-9-2Z" fill="#ff687c"/>
        <circle cx="40" cy="23" r="3" fill="#ff8fa0"/>
      </g>
      <circle cx="25" cy="42" r="1.6" fill="${INK}"/>
      <circle cx="31" cy="43.5" r="1.6" fill="${INK}"/>
      <path d="M26.5 46q1.8 1.6 3.5.3" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="49" cy="43.5" r="1.6" fill="${INK}"/>
      <circle cx="55" cy="42" r="1.6" fill="${INK}"/>
      <path d="M50 46.3q1.8 1.3 3.5-.3" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
    `,
  }),
  xmasStarSticker({
    id: "xmas-angel",
    page: "xmas-gifts",
    name: ["Starlight Angel", "北极星小天使"],
    target: 900,
    tilt: 1.8,
    enVerb: "meet the Starlight Christmas Angel",
    zhVerb: "遇见北极星圣诞小天使",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="40" cy="13" rx="10" ry="3.2" fill="none" stroke="#ffd84d" stroke-width="3"/>
        <path d="M27 42c-12-7-16 0-12 8 3 5 9 4 14 0Zm26 0c12-7 16 0 12 8-3 5-9 4-14 0Z" fill="#fffdf8"/>
        <path d="M27 42h26l6 22H21Z" fill="#ffe6f0"/>
        <circle cx="40" cy="30" r="12" fill="#ffe2cc"/>
        <path d="M28 29c2-9 22-9 24 0-4-3-20-3-24 0Z" fill="#ffe074"/>
        <path d="m40 43 2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8Z" fill="#ffe066"/>
      </g>
      <circle cx="35.5" cy="30.5" r="1.9" fill="${INK}"/>
      <circle cx="44.5" cy="30.5" r="1.9" fill="${INK}"/>
      <circle cx="36.1" cy="29.9" r=".6" fill="#fff"/>
      <circle cx="45.1" cy="29.9" r=".6" fill="#fff"/>
      <path d="M37.5 34q2.5 2.2 5 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="32.2" cy="33.5" rx="2.2" ry="1.2" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="47.8" cy="33.5" rx="2.2" ry="1.2" fill="#ff9eb8" opacity=".85"/>
    `,
  }),
];
