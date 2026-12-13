// Mandarin-exclusive Sticker Book pack: 8 themed pages (48 pure-vector kawaii stickers).

const INK = "#3c354a";

const WEST_LAKE_PAGODA = `
  <path d="M-7 0h14L6-3H-6Z" fill="#92a4ae"/>
  <path d="M-6-3h12L4-7H-4Z" fill="#b8c9cc"/>
  <path d="M-4-7c-5-3-5-10 0-13h8c5 3 5 10 0 13Z" fill="#c6d4d2"/>
  <path d="M-3-20v-4h6v4" fill="#839ba6"/>
  <path d="M-8-20q4-1 5-3h6q1 2 5 3-8 2-16 0Z" fill="#9db5ba"/>
  <path d="M-6-24q3-1 5-4h2q2 3 5 4-6 2-12 0Z" fill="#b8cbce"/>
  <path d="M0-31q1 1 1 2c3 2 1 4-1 4s-4-2-1-4q0-1 1-2Z" fill="#c6d4d2"/>
  <g fill="#ffe38a" stroke-width=".75">
    <circle cx="-4.2" cy="-14" r="1.1"/>
    <circle cy="-13.3" r="1.6"/>
    <circle cx="4.2" cy="-14" r="1.1"/>
  </g>
`;

export const ZH_PAGES = [
  {
    id: "sky",
    album: "zh",
    number: 1,
    title: ["Dreamy Sky", "梦幻天空"],
    subtitle: ["Rainbows, wings & stardust", "彩虹、小翅膀与星光"],
    accent: "#f48fb1",
    tabBg: "#ffe7ef",
  },
  {
    id: "sweet",
    album: "zh",
    number: 2,
    title: ["Sweet Tales", "甜美童话"],
    subtitle: ["Fluffy friends & yummy treats", "软萌伙伴与甜甜点心"],
    accent: "#9f84e8",
    tabBg: "#efe9ff",
  },
  {
    id: "zoo",
    album: "zh",
    number: 3,
    title: ["Forest × Hangzhou Zoo", "软萌森林 · 杭州动物园"],
    subtitle: ["Pandas, sun bears & woodland pals", "大熊猫、招手马来熊与森林萌友"],
    accent: "#5eb878",
    tabBg: "#e4f7e8",
  },
  {
    id: "china-heritage",
    album: "zh",
    number: 4,
    title: ["Classic China · Relics", "锦绣中国 · 丝路与古迹"],
    subtitle: ["Great Wall, Flying Horse & Silk Road", "万里长城、马踏飞燕与丝路奇珍"],
    accent: "#e58852",
    tabBg: "#fff0e2",
  },
  {
    id: "china-scenery",
    album: "zh",
    number: 5,
    title: ["Classic China · Scenery", "锦绣中国 · 山河与名胜"],
    subtitle: ["West Lake, Guilin & sunrise peaks", "西湖三潭、桂林山水与锦绣名山"],
    accent: "#3fa89b",
    tabBg: "#e2f7f4",
  },
  {
    id: "aquarium",
    album: "zh",
    number: 6,
    title: ["Dreamy Aquarium", "梦幻海洋馆"],
    subtitle: ["Whales, dolphins & playful sea lions", "小鲸鱼、跃圈海豚与顶球海狮"],
    accent: "#52a8e6",
    tabBg: "#e3f3ff",
  },
  {
    id: "jiangnan",
    album: "zh",
    number: 7,
    title: ["Jiangnan Water Town", "江南古镇"],
    subtitle: ["Oil-paper umbrellas, tanghulu & bridges", "油纸伞、糖葫芦与小桥流水"],
    accent: "#e87c8c",
    tabBg: "#ffeaee",
  },
  {
    id: "space-tech",
    album: "zh",
    number: 8,
    title: ["Space × Science Museum", "星际漫游 · 科技馆"],
    subtitle: ["Rockets, robots & starry adventures", "宇宙冒险、萌萌机器人与观星穹顶"],
    accent: "#7278d9",
    tabBg: "#eaeaff",
  },
];

function zhStarSticker({id, page, name, target, tilt, zhVerb, enVerb, art}) {
  return {
    id,
    album: "zh",
    page,
    name,
    kind: "stars",
    target,
    tilt,
    value: track => track.stars,
    progressText: (current, goal) => `⭐ ${current}/${goal}`,
    hint: (remaining, lang, {activeLanguage} = {}) => {
      if (lang === "zh") {
        const prefix = activeLanguage === "en" ? "切换到普通话模式，" : "";
        return `${prefix}再收集 ${remaining} 颗中文星星，就能${zhVerb}！`;
      }
      const prefix = activeLanguage === "en" ? "Switch to Mandarin mode and collect " : "Collect ";
      return `${prefix}${remaining} more Mandarin stars to ${enVerb}!`;
    },
    unlockedNote: [
      `Earned with ${target} Mandarin stars!`,
      `累计收集 ${target} 颗中文星星达成！`,
    ],
    art,
  };
}

function zhStatSticker({id, page, name, target, tilt, statKey, icon, zhLabel, enLabel, zhHint, enHint, unlockedNote, art}) {
  return {
    id,
    album: "zh",
    page,
    name,
    kind: "special",
    target,
    tilt,
    value: track => track.stats[statKey],
    progressText: (current, goal, lang) => lang === "zh"
      ? `${icon} ${zhLabel} ${current}/${goal}`
      : `${icon} ${enLabel} ${current}/${goal}`,
    hint: (remaining, lang, {activeLanguage} = {}) => {
      if (lang === "zh") {
        const prefix = activeLanguage === "en" ? "在普通话模式下，" : "";
        return `${prefix}${zhHint(remaining)}`;
      }
      const prefix = activeLanguage === "en" ? "In Mandarin mode, " : "";
      return `${prefix}${enHint(remaining)}`;
    },
    unlockedNote,
    art,
  };
}

export const ZH_STICKERS = [
  // ── Page 1: Dreamy Sky (Original) ────────────────────────────────────
  {
    id: "rainbow",
    album: "zh",
    page: "sky",
    name: ["Rainbow", "彩虹"],
    kind: "stars",
    target: 10,
    tilt: -2.4,
    value: track => track.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang, {activeLanguage} = {}) => lang === "zh"
      ? `${activeLanguage === "en" ? "切换到普通话模式，" : ""}再收集 ${remaining} 颗星星，就能点亮彩虹贴纸啦！`
      : `${activeLanguage === "en" ? "Switch to Mandarin mode and collect " : "Collect "}${remaining} more stars to earn the Rainbow sticker!`,
    unlockedNote: ["Earned with 10 Mandarin stars!", "累计收集 10 颗星星达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M15 51a25 25 0 0 1 50 0" fill="none" stroke="${INK}" stroke-width="19"/>
        <path d="M15 51a25 25 0 0 1 50 0" fill="none" stroke="#ff94aa" stroke-width="15"/>
        <path d="M20.5 51a19.5 19.5 0 0 1 39 0" fill="none" stroke="#ffd86e" stroke-width="10"/>
        <path d="M25.5 51a14.5 14.5 0 0 1 29 0" fill="none" stroke="#8ce0b3" stroke-width="6.5"/>
        <path d="M30 51a10 10 0 0 1 20 0" fill="none" stroke="#90d2f5" stroke-width="4.5"/>
        <path d="M10 56c-4 0-6-4-4-7 1-3 4-4 6-3 1-5 7-7 11-4 4-2 9 0 9 5 4 0 5 5 2 8-1 1-3 1-5 1Z" fill="#fffdf8"/>
        <path d="M47 56c-4 0-6-4-4-7 1-3 4-4 6-3 1-5 7-7 11-4 4-2 9 0 9 5 4 0 5 5 2 8-1 1-3 1-5 1Z" fill="#fffdf8"/>
      </g>
      <g fill="#ffb3c6" opacity=".85">
        <ellipse cx="14.5" cy="52.5" rx="2.1" ry="1.3"/><ellipse cx="26.5" cy="52.5" rx="2.1" ry="1.3"/>
        <ellipse cx="52.5" cy="52.5" rx="2.1" ry="1.3"/><ellipse cx="64.5" cy="52.5" rx="2.1" ry="1.3"/>
      </g>
      <g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round">
        <path d="M17.5 51q1.5-2 3 0m2.5 0q1.5-2 3 0m-6.5 2.5q2 1.8 4 0"/>
        <path d="M55.5 51q1.5-2 3 0m2.5 0q1.5-2 3 0m-6.5 2.5q2 1.8 4 0"/>
      </g>
      <path d="m22 22 1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2Z" fill="#ffe169"/>
      <path d="m61 19 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffe169"/>
    `,
  },
  {
    id: "bird",
    album: "zh",
    page: "sky",
    name: ["Little Bird", "歌唱小鸟"],
    kind: "stars",
    target: 20,
    tilt: 2.2,
    value: track => track.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang, {activeLanguage} = {}) => lang === "zh"
      ? `${activeLanguage === "en" ? "切换到普通话模式，" : ""}再收集 ${remaining} 颗星星，就能迎来歌唱小鸟啦！`
      : `${activeLanguage === "en" ? "Switch to Mandarin mode and collect " : "Collect "}${remaining} more stars to welcome the Little Bird!`,
    unlockedNote: ["Earned with 20 Mandarin stars!", "累计收集 20 颗星星达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M35 58v7m-3 0h6m8-7v7m-3 0h6" fill="none"/>
        <path d="M23 47 11 41l4 8-5 4 14 1Z" fill="#6ebce8"/>
        <path d="M36 25c-2-5 1-9 5-7 1-4 6-4 7 1 10 2 15 10 15 20 0 12-9 20-22 20-12 0-20-8-20-18 0-9 6-15 15-16Z" fill="#92d8f8"/>
        <path d="M33 58c8 1 18-3 22-12-3-5-10-6-15-2-6 4-9 9-7 14Z" fill="#fff6d1" stroke="none"/>
        <path d="M31 39c6-2 13 0 15 6-2 6-9 9-16 7-5-1-5-11 1-13Z" fill="#6ebce8"/>
        <path d="M62 35l8 3-8 4Z" fill="#ffb155"/>
      </g>
      <circle cx="52.5" cy="34.5" r="3.4" fill="${INK}"/>
      <circle cx="53.6" cy="33.3" r="1.2" fill="#fff"/>
      <ellipse cx="50" cy="40.5" rx="3.4" ry="2.1" fill="#ff9ebb" opacity=".85"/>
      <path d="M33 29q5-2 9-1" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
      <g transform="translate(59 14)" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 11V3l8-2v8" fill="none"/>
        <ellipse cx="2.5" cy="11.5" rx="2.6" ry="2" fill="#ff8fab"/>
        <ellipse cx="10.5" cy="9.5" rx="2.6" ry="2" fill="#ffd166"/>
      </g>
    `,
  },
  {
    id: "butterfly",
    album: "zh",
    page: "sky",
    name: ["Butterfly", "花园蝴蝶"],
    kind: "stars",
    target: 35,
    tilt: -1.8,
    value: track => track.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang, {activeLanguage} = {}) => lang === "zh"
      ? `${activeLanguage === "en" ? "切换到普通话模式，" : ""}再收集 ${remaining} 颗星星，花园蝴蝶就会飞来哦！`
      : `${activeLanguage === "en" ? "Switch to Mandarin mode and collect " : "Collect "}${remaining} more stars to invite the Butterfly!`,
    unlockedNote: ["Earned with 35 Mandarin stars!", "累计收集 35 颗星星达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M36 25c-4-7-9-10-12-8m20 8c4-7 9-10 12-8" fill="none"/>
        <circle cx="23.5" cy="17.5" r="2.3" fill="#ff92b6"/>
        <circle cx="56.5" cy="17.5" r="2.3" fill="#ff92b6"/>
        <path d="M37 43C20 43 12 52 17 61c5 8 18 3 21-10Z" fill="#cdb6f8"/>
        <path d="M43 43c17 0 25 9 20 18-5 8-18 3-21-10Z" fill="#cdb6f8"/>
        <path d="M37 38C25 18 11 20 11 33c0 11 11 16 25 11Z" fill="#ffa4c3"/>
        <path d="M43 38c12-20 26-18 26-5 0 11-11 16-25 11Z" fill="#ffa4c3"/>
        <circle cx="22" cy="33" r="5" fill="#ffe680" stroke="none"/>
        <circle cx="58" cy="33" r="5" fill="#ffe680" stroke="none"/>
        <circle cx="24" cy="54" r="3.4" fill="#b4f0d2" stroke="none"/>
        <circle cx="56" cy="54" r="3.4" fill="#b4f0d2" stroke="none"/>
        <rect x="35.5" y="25" width="9" height="33" rx="4.5" fill="#ffe074"/>
      </g>
      <circle cx="38" cy="31" r="1.4" fill="${INK}"/>
      <circle cx="42" cy="31" r="1.4" fill="${INK}"/>
      <path d="M38.5 34q1.5 1.8 3 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="36.8" cy="33.5" rx="1.4" ry=".9" fill="#ff98b5"/>
      <ellipse cx="43.2" cy="33.5" rx="1.4" ry=".9" fill="#ff98b5"/>
    `,
  },
  zhStatSticker({
    id: "wand",
    page: "sky",
    name: ["Magic Wand", "魔法星棒"],
    target: 3,
    tilt: 2.6,
    statKey: "bestStreak",
    icon: "🌈",
    zhLabel: "连对",
    enLabel: "Streak",
    zhHint: () => "一口气连续答对 3 题，就能解锁魔法星棒！",
    enHint: () => "get 3 answers right in a row to unlock the Magic Wand!",
    unlockedNote: ["Earned with a 3-answer Mandarin streak!", "中文模式连续答对 3 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 66 44 40l4 4-26 26a2.8 2.8 0 0 1-4-4Z" fill="#ff9ec0"/>
        <path d="M24 60l4 4m4-12 4 4m4-12 4 4" stroke="#fff6e0" stroke-width="2"/>
        <path d="M36 42c-7-1-10 4-7 7 3 3 9 1 11-3-1 5 1 10 5 10 4 0 6-6 2-11Z" fill="#c5a9f7"/>
        <circle cx="41.5" cy="43.5" r="3.6" fill="#ff8fb3"/>
        <path d="m51 12 4.6 9.6 10.6 1.5-7.7 7.4 1.9 10.5L51 36l-9.4 5 1.9-10.5-7.7-7.4 10.6-1.5Z" fill="#ffe066"/>
      </g>
      <circle cx="47.5" cy="27" r="1.7" fill="${INK}"/>
      <circle cx="54.5" cy="27" r="1.7" fill="${INK}"/>
      <path d="M49.2 30.2q1.8 2 3.6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="45.2" cy="29.5" rx="2" ry="1.2" fill="#ff9eb8"/>
      <ellipse cx="56.8" cy="29.5" rx="2" ry="1.2" fill="#ff9eb8"/>
      <path d="m22 25 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" fill="#ffe169"/>
      <path d="m66 47 1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1Z" fill="#92d8f8"/>
    `,
  }),
  zhStatSticker({
    id: "moon",
    page: "sky",
    name: ["Sleepy Moon", "晚安月亮"],
    target: 3,
    tilt: -2.1,
    statKey: "lagoonSolved",
    icon: "🌙",
    zhLabel: "泻湖",
    enLabel: "Lagoon",
    zhHint: remaining => `去「月光泻湖」场景再答对 ${remaining} 题，就能收集晚安月亮！`,
    enHint: remaining => `solve ${remaining} more in Moonlight Lagoon to earn Sleepy Moon!`,
    unlockedNote: ["Earned in Moonlight Lagoon (Mandarin)!", "在月光泻湖答对 3 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M47 14a25 25 0 1 0 16 44 20 20 0 0 1-16-44Z" fill="#ffe370"/>
        <path d="m52 24 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6-4.3-4.2 6-.9Z" fill="#ffba6b"/>
        <path d="M35 61c-4 0-6-3-4-6 1-3 4-3 6-2 2-5 8-6 12-3 4-1 8 1 8 5 4 0 5 5 1 7-1 1-3 1-5 1H35Z" fill="#f5f3ff"/>
      </g>
      <path d="M23.5 39q3 3 6 0m-3.5 6.5q3 2.3 5.5 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="26.5" cy="43.5" rx="2.7" ry="1.6" fill="#ffa1b8" opacity=".85"/>
      <path d="M23 27q2-5 6-8" fill="none" stroke="#fff8d1" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      <path d="m65 18 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#d9c6ff"/>
    `,
  }),
  zhStatSticker({
    id: "unicorn",
    page: "sky",
    name: ["Unicorn", "梦幻独角兽"],
    target: 5,
    tilt: 1.9,
    statKey: "bestStreak",
    icon: "✨",
    zhLabel: "连对",
    enLabel: "Streak",
    zhHint: () => "一口气连续答对 5 题，就能召唤梦幻独角兽！",
    enHint: () => "get 5 answers right in a row to summon the Unicorn!",
    unlockedNote: ["Earned with a 5-answer Mandarin streak!", "中文模式连续答对 5 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M26 30c-10 3-13 14-8 22-4 5-2 11 4 11 4 0 8-3 10-7Z" fill="#92dfda"/>
        <path d="M31 24c-11 0-17 10-14 21-4 4-2 10 4 11 5 1 10-3 12-9Z" fill="#c7a9f7"/>
        <path d="m45 25 11-14-3 17Z" fill="#ffe066"/>
        <path d="M48 21l5-1m-4 4 4-1" stroke="#e4a928" stroke-width="1.6"/>
        <path d="M34 26 28 14l13 7Z" fill="#fff8f6"/>
        <path d="M34 24 31 18l6 4Z" fill="#ffaec6" stroke="none"/>
        <path d="M30 28c6-5 18-5 24 2 4 4 8 8 11 12 3 4 1 10-4 11-5 1-10-1-13-4l-1 17H26l2-18c-3-7-2-15 2-20Z" fill="#fffaf8"/>
        <path d="M38 23c-7 2-12 8-12 16 5 0 9-3 12-7 2 3 6 4 10 3-1-6-4-10-10-12Z" fill="#ff9ec0"/>
        <path d="M59 42c4 1 6 5 4 9-3 4-9 3-12 0 1-5 4-9 8-9Z" fill="#ffe1ea" stroke="none"/>
      </g>
      <path d="M44 38q3-3.5 6 0" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M49 36.5 51.5 35" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="45.5" cy="43" rx="3.2" ry="1.9" fill="#ffa3bf" opacity=".85"/>
      <circle cx="59.5" cy="44.5" r="1.3" fill="${INK}"/>
      <path d="M55 48q2.5 2.4 5.5 0" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <path d="m64 17 1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3Z" fill="#ffe066"/>
    `,
  }),

  // ── Page 2: Sweet Tales (Original) ───────────────────────────────────
  zhStatSticker({
    id: "flower",
    page: "sweet",
    name: ["Happy Daisy", "微笑小花"],
    target: 1,
    tilt: -2.2,
    statKey: "roundsCompleted",
    icon: "🌼",
    zhLabel: "冒险",
    enLabel: "Round",
    zhHint: () => "完整玩完 1 轮大冒险，就能收获微笑小花！",
    enHint: () => "finish 1 full round to bloom the Happy Daisy!",
    unlockedNote: ["Earned by finishing a Mandarin round!", "完成 1 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 44v23" fill="none" stroke="#5da862" stroke-width="4.5"/>
        <path d="M40 44v23" fill="none" stroke="${INK}" stroke-width="2"/>
        <path d="M39 59c-9-1-15-6-14-11 7-1 13 3 14 11Z" fill="#89d47c"/>
        <path d="M41 56c9-1 15-6 14-11-7-1-13 3-14 11Z" fill="#89d47c"/>
        <circle cx="40" cy="18" r="9.5" fill="#ffb3c8"/>
        <circle cx="53" cy="25.5" r="9.5" fill="#fff7e2"/>
        <circle cx="53" cy="40.5" r="9.5" fill="#ffb3c8"/>
        <circle cx="40" cy="48" r="9.5" fill="#fff7e2"/>
        <circle cx="27" cy="40.5" r="9.5" fill="#ffb3c8"/>
        <circle cx="27" cy="25.5" r="9.5" fill="#fff7e2"/>
        <circle cx="40" cy="33" r="12.5" fill="#ffdc62"/>
      </g>
      <circle cx="35.5" cy="31.5" r="1.9" fill="${INK}"/>
      <circle cx="44.5" cy="31.5" r="1.9" fill="${INK}"/>
      <circle cx="36.2" cy="30.8" r=".7" fill="#fff"/>
      <circle cx="45.2" cy="30.8" r=".7" fill="#fff"/>
      <path d="M37 35.8q3 3.2 6 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="32.5" cy="34.8" rx="2.3" ry="1.4" fill="#ff9cb8" opacity=".85"/>
      <ellipse cx="47.5" cy="34.8" rx="2.3" ry="1.4" fill="#ff9cb8" opacity=".85"/>
    `,
  }),
  zhStarSticker({
    id: "cat",
    page: "sweet",
    name: ["Sweet Kitten", "小猫咪"],
    target: 50,
    tilt: 2.3,
    zhVerb: "抱走软萌小猫咪",
    enVerb: "adopt the Sweet Kitten",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 37 16 18q0-4 4-2l14 9h12l14-9q4-2 4 2l-3 19c4 22-45 25-42 0Z" fill="#ffd478"/>
        <path d="m20 22 8 6-7 4Zm40 0-8 6 7 4Z" fill="#ffa3b5" stroke="none"/>
        <path d="M36 25v4m4-4v5m4-5v4" stroke="#e4a448" stroke-width="2"/>
        <path d="M47 21c5-5 11-5 11-1 0 4-6 5-10 3 5 3 10 3 11-1 1-4-5-6-12-1Z" fill="#ff8fb3"/>
        <path d="M48 21q-6-6-9-1t7 5" fill="#ff8fb3"/>
        <circle cx="49" cy="22" r="2.8" fill="#ff6e9c"/>
        <ellipse cx="29" cy="59" rx="6" ry="4.2" fill="#fff2d2"/>
        <ellipse cx="51" cy="59" rx="6" ry="4.2" fill="#fff2d2"/>
      </g>
      <circle cx="31" cy="40" r="2.5" fill="${INK}"/>
      <circle cx="49" cy="40" r="2.5" fill="${INK}"/>
      <circle cx="31.9" cy="39" r=".9" fill="#fff"/>
      <circle cx="49.9" cy="39" r=".9" fill="#fff"/>
      <ellipse cx="26.5" cy="44.5" rx="3" ry="1.8" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="53.5" cy="44.5" rx="3" ry="1.8" fill="#ff9eb8" opacity=".8"/>
      <path d="m38 43 2 2.2 2-2.2Z" fill="#ff87a2"/>
      <path d="M35.5 46.5q2.2 2.4 4.5 0 2.3 2.4 4.5 0" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M21 42l-7-1.5m7 4.5-7 1M59 42l7-1.5m-7 4.5 7 1" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "bunny",
    page: "sweet",
    name: ["Fluffy Bunny", "小白兔"],
    target: 70,
    tilt: -1.7,
    zhVerb: "遇见垂耳小白兔",
    enVerb: "meet the Fluffy Bunny",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M31 32c-4-12-3-21 3-22 6-1 8 8 6 21Z" fill="#fffaf6"/>
        <path d="M31.5 29c-2-9-1-15 2-15.5 3-.5 4.5 5 3.5 15Z" fill="#ffb8c9" stroke="none"/>
        <path d="M44 30c3-11 10-19 16-15 5 3 2 14-8 19Z" fill="#fffaf6"/>
        <path d="M46 28c2-8 7-13 11-10 3 2 1 9-6 13Z" fill="#ffb8c9" stroke="none"/>
        <path d="M20 46c0-11 9-18 20-18s20 7 20 18c0 11-9 18-20 18s-20-7-20-18Z" fill="#fffaf6"/>
        <path d="M39 62c-7-5-12-4-12 1s6 6 12 2c6 4 12 3 12-2s-5-6-12-1Z" fill="#89dec6"/>
        <circle cx="40" cy="63" r="3" fill="#68cbb0"/>
      </g>
      <circle cx="32" cy="44" r="2.5" fill="${INK}"/>
      <circle cx="48" cy="44" r="2.5" fill="${INK}"/>
      <circle cx="32.9" cy="43" r=".9" fill="#fff"/>
      <circle cx="48.9" cy="43" r=".9" fill="#fff"/>
      <ellipse cx="27.5" cy="49" rx="3.4" ry="2" fill="#ffa3bc" opacity=".85"/>
      <ellipse cx="52.5" cy="49" rx="3.4" ry="2" fill="#ffa3bc" opacity=".85"/>
      <ellipse cx="40" cy="47.5" rx="2.3" ry="1.6" fill="#ff8ca6"/>
      <path d="M36 51q2 2.4 4 0 2 2.4 4 0" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "ice-cream",
    page: "sweet",
    name: ["Ice Cream", "草莓冰淇淋"],
    target: 95,
    tilt: 2.1,
    zhVerb: "解锁草莓冰淇淋",
    enVerb: "enjoy the Ice Cream",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="m26 42 12 25q2 4 4 0l12-25Z" fill="#efc27a"/>
        <path d="m30 48 15 9m-12 2 14-9" stroke="#c39047" stroke-width="1.8"/>
        <path d="M23 44c-6-4-5-14 2-17 2-9 10-13 15-13 9 0 15 6 16 13 7 3 8 13 1 17-4 2-8 1-11-2-4 4-9 4-12 0-3 3-7 4-11 2Z" fill="#ffa5bc"/>
        <path d="M27 33c3-6 9-9 14-8" fill="none" stroke="#ffd8e4" stroke-width="2.6"/>
        <circle cx="40" cy="14" r="5" fill="#ff6b7c"/>
        <path d="M40 10c2-4 6-5 8-3" fill="none"/>
      </g>
      <circle cx="34" cy="29" r="2.1" fill="${INK}"/>
      <circle cx="46" cy="29" r="2.1" fill="${INK}"/>
      <circle cx="34.7" cy="28.3" r=".7" fill="#fff"/>
      <circle cx="46.7" cy="28.3" r=".7" fill="#fff"/>
      <path d="M37 33q3 3 6 0" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <ellipse cx="30" cy="32.5" rx="2.4" ry="1.4" fill="#ff7d9e" opacity=".75"/>
      <ellipse cx="50" cy="32.5" rx="2.4" ry="1.4" fill="#ff7d9e" opacity=".75"/>
      <path d="M27 24l3 1m22-1-2 2m-12 13 3 .5" stroke="#fff3a8" stroke-width="2.4" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "cupcake",
    page: "sweet",
    name: ["Cupcake", "纸杯蛋糕"],
    target: 120,
    tilt: -2.3,
    zhVerb: "解锁甜甜纸杯蛋糕",
    enVerb: "bake the Cupcake",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 44h38l-5 21q-1 3-4 3H30q-3 0-4-3Z" fill="#cbb7f7"/>
        <path d="M30 45l2 22m8-22v22m10-22-2 22" stroke="#a68fe0" stroke-width="1.8"/>
        <path d="M19 44c-4-4-2-12 4-13 1-7 7-11 13-11 1-5 6-8 10-7 2 4 1 6 3 8 6 1 11 5 11 10 5 2 6 10 1 13-4 3-9 2-12-1-4 3-9 3-13 0-4 3-12 4-17 1Z" fill="#ffa8c4"/>
        <path d="M34 24c0-5 3-10 6-10s6 5 6 10c0 3-3 5-6 5s-6-2-6-5Z" fill="#ff6b84"/>
        <path d="M36 16l4 2 4-2" fill="none" stroke="#6ec274" stroke-width="2.4"/>
      </g>
      <circle cx="34.5" cy="54" r="1.9" fill="${INK}"/>
      <circle cx="45.5" cy="54" r="1.9" fill="${INK}"/>
      <path d="M37.5 57.5q2.5 2.5 5 0" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <ellipse cx="31" cy="56.8" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49" cy="56.8" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <circle cx="27" cy="36" r="1.8" fill="#ffe678"/>
      <circle cx="52" cy="35" r="1.8" fill="#8de3ca"/>
      <circle cx="39" cy="33" r="1.8" fill="#fff9e2"/>
    `,
  }),
  zhStatSticker({
    id: "crown",
    page: "sweet",
    name: ["Princess Crown", "闪亮皇冠"],
    target: 30,
    tilt: 1.8,
    statKey: "totalSolved",
    icon: "👑",
    zhLabel: "答对",
    enLabel: "Solved",
    zhHint: remaining => `累计再答对 ${remaining} 道题，就能戴上闪亮皇冠！`,
    enHint: remaining => `solve ${remaining} more equations to earn the Princess Crown!`,
    unlockedNote: ["Earned by solving 30 Mandarin equations!", "累计答对 30 道题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 56 13 28l15 11 12-17 12 17 15-11-3 28Z" fill="#ffe066"/>
        <rect x="15" y="51" width="50" height="9" rx="4.5" fill="#f8be45"/>
        <circle cx="13" cy="25" r="4" fill="#fffdf6"/>
        <circle cx="40" cy="18" r="4.8" fill="#fffdf6"/>
        <circle cx="67" cy="25" r="4" fill="#fffdf6"/>
        <path d="M40 47c-6-4-7-9-3.5-11.5 2-1.5 3.5.5 3.5 1.5 0-1 1.5-3 3.5-1.5C47 38 46 43 40 47Z" fill="#ff7ba6"/>
        <circle cx="25" cy="44" r="3.6" fill="#82d8f0"/>
        <circle cx="55" cy="44" r="3.6" fill="#c6a2f7"/>
      </g>
      <circle cx="28" cy="55.5" r="1.8" fill="#fff9d6"/>
      <circle cx="40" cy="55.5" r="1.8" fill="#fff9d6"/>
      <circle cx="52" cy="55.5" r="1.8" fill="#fff9d6"/>
      <path d="m25 14 1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1Z" fill="#ffe066"/>
      <path d="m56 13 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffa3c1"/>
    `,
  }),

  // ── Page 3: Forest × Hangzhou Zoo (软萌森林 · 杭州动物园) ────────────
  zhStarSticker({
    id: "zh-panda",
    page: "zoo",
    name: ["Bamboo Panda", "竹笋大熊猫"],
    target: 600,
    tilt: -2.1,
    zhVerb: "去杭州动物园抱走竹笋大熊猫",
    enVerb: "meet the Bamboo Panda",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="23" cy="22" r="7.5" fill="#463e52"/>
        <circle cx="57" cy="22" r="7.5" fill="#463e52"/>
        <ellipse cx="40" cy="56" rx="18" ry="13" fill="#fffdf9"/>
        <path d="M22 50c-5 2-6 8-2 11 4 3 10 0 10-5" fill="#463e52"/>
        <path d="M58 50c5 2 6 8 2 11-4 3-10 0-10-5" fill="#463e52"/>
        <ellipse cx="29" cy="65" rx="6.5" ry="4.5" fill="#463e52"/>
        <ellipse cx="51" cy="65" rx="6.5" ry="4.5" fill="#463e52"/>
        <ellipse cx="40" cy="36" rx="20" ry="17" fill="#fffdf9"/>
        <ellipse cx="31" cy="36" rx="6" ry="5" transform="rotate(-18 31 36)" fill="#463e52"/>
        <ellipse cx="49" cy="36" rx="6" ry="5" transform="rotate(18 49 36)" fill="#463e52"/>
        <path d="M55 59 64 25" stroke="#62b56e" stroke-width="3.6"/>
        <path d="M60 35c5-4 10-3 10 1-4 3-8 2-10-1Zm-2 8c-5-3-9-1-8 3 4 2 7 0 8-3Z" fill="#89d988"/>
      </g>
      <circle cx="32" cy="35.5" r="2" fill="#fff"/>
      <circle cx="48" cy="35.5" r="2" fill="#fff"/>
      <circle cx="32.4" cy="35.5" r="1" fill="${INK}"/>
      <circle cx="47.6" cy="35.5" r="1" fill="${INK}"/>
      <ellipse cx="40" cy="40.5" rx="2.7" ry="1.8" fill="${INK}"/>
      <path d="M36.5 43.5q1.8 2 3.5 0 1.7 2 3.5 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="26" cy="42" rx="3" ry="1.7" fill="#ffa3bc" opacity=".85"/>
      <ellipse cx="54" cy="42" rx="3" ry="1.7" fill="#ffa3bc" opacity=".85"/>
    `,
  }),
  zhStarSticker({
    id: "zh-sunbear",
    page: "zoo",
    name: ["Waving Sun Bear", "招手马来熊"],
    target: 750,
    tilt: 2.3,
    zhVerb: "和会站立招手的马来熊击掌",
    enVerb: "wave hello to the Sun Bear",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="26" cy="21" r="5.5" fill="#51465c"/>
        <circle cx="52" cy="21" r="5.5" fill="#51465c"/>
        <path d="M26 42c-9-5-14-14-10-18 4-4 11 3 15 11Z" fill="#51465c"/>
        <path d="M51 44c8 1 13 6 11 11-2 5-8 4-12 0Z" fill="#51465c"/>
        <path d="M25 41c-2 12 0 23 6 26h16c6-3 8-14 6-26Z" fill="#51465c"/>
        <path d="M31 46c3 6 13 6 16 0 2 6-2 11-8 11s-10-5-8-11Z" fill="#ffd966" stroke="none"/>
        <ellipse cx="39" cy="31" rx="15" ry="13.5" fill="#51465c"/>
        <ellipse cx="39" cy="35.5" rx="8.5" ry="6.2" fill="#f8d89c"/>
        <ellipse cx="33" cy="67" rx="5" ry="3.2" fill="#3c3347"/>
        <ellipse cx="45" cy="67" rx="5" ry="3.2" fill="#3c3347"/>
      </g>
      <circle cx="33.5" cy="29.5" r="2.1" fill="#fff"/>
      <circle cx="44.5" cy="29.5" r="2.1" fill="#fff"/>
      <circle cx="33.8" cy="29.5" r="1.2" fill="${INK}"/>
      <circle cx="44.2" cy="29.5" r="1.2" fill="${INK}"/>
      <ellipse cx="39" cy="33.8" rx="2.4" ry="1.7" fill="${INK}"/>
      <path d="M36 37q3 2.5 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="29" cy="35" rx="2.5" ry="1.5" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="49" cy="35" rx="2.5" ry="1.5" fill="#ff9eb8" opacity=".8"/>
      <path d="M13 18c-3-1-4-4-2-6m7 2c-1-3 0-5 2-6" fill="none" stroke="#ffba5a" stroke-width="2" stroke-linecap="round"/>
    `,
  }),
  zhStatSticker({
    id: "zh-redpanda",
    page: "zoo",
    name: ["Red Panda", "毛绒小熊猫"],
    target: 50,
    tilt: -1.9,
    statKey: "subSolved",
    icon: "🦝",
    zhLabel: "减法",
    enLabel: "Minus",
    zhHint: remaining => `在减法或混合模式再答对 ${remaining} 道减法题，就能遇见毛绒小熊猫！`,
    enHint: remaining => `solve ${remaining} more subtraction equations to meet the Red Panda!`,
    unlockedNote: ["Earned by solving 50 Mandarin subtractions!", "中文模式答对 50 道减法题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M47 56c12 4 23-2 22-12-1-8-10-10-17-3Z" fill="#e87d4b"/>
        <path d="M55 44c2 5 2 9 0 12m6-14c2 4 2 9 0 12" stroke="#f8c89c" stroke-width="3.4"/>
        <path d="M47 56c12 4 23-2 22-12-1-8-10-10-17-3Z" fill="none"/>
        <ellipse cx="36" cy="54" rx="14" ry="11" fill="#e87d4b"/>
        <ellipse cx="36" cy="57" rx="8" ry="6" fill="#593f3b" stroke="none"/>
        <path d="m20 27-3-12 12 6Zm32 0 3-12-12 6Z" fill="#fffaf3"/>
        <path d="m21 25-2-7 7 4Zm30 0 2-7-7 4Z" fill="#e87d4b" stroke="none"/>
        <ellipse cx="36" cy="36" rx="17" ry="14" fill="#e87d4b"/>
        <path d="M21 38c3-4 8-3 10 2 3-3 7-3 10 0 2-5 7-6 10-2 0 7-7 11-15 11s-15-4-15-11Z" fill="#fffaf3" stroke="none"/>
        <ellipse cx="29" cy="64" rx="4.8" ry="3.2" fill="#4f3936"/>
        <ellipse cx="43" cy="64" rx="4.8" ry="3.2" fill="#4f3936"/>
      </g>
      <circle cx="29.5" cy="34.5" r="2.2" fill="${INK}"/>
      <circle cx="42.5" cy="34.5" r="2.2" fill="${INK}"/>
      <circle cx="30.2" cy="33.8" r=".8" fill="#fff"/>
      <circle cx="43.2" cy="33.8" r=".8" fill="#fff"/>
      <circle cx="29.5" cy="29.5" r="2.1" fill="#fffaf3"/>
      <circle cx="42.5" cy="29.5" r="2.1" fill="#fffaf3"/>
      <ellipse cx="36" cy="38.5" rx="2.4" ry="1.6" fill="${INK}"/>
      <path d="M33 41.5q3 2.3 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="25" cy="39.5" rx="2.6" ry="1.5" fill="#ffa0b8" opacity=".8"/>
      <ellipse cx="47" cy="39.5" rx="2.6" ry="1.5" fill="#ffa0b8" opacity=".8"/>
    `,
  }),
  zhStarSticker({
    id: "zh-giraffe",
    page: "zoo",
    name: ["Baby Giraffe", "探头长颈鹿"],
    target: 900,
    tilt: 2.0,
    zhVerb: "喂探头长颈鹿吃嫩叶",
    enVerb: "feed the Baby Giraffe",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M35 19v-7m12 7v-7" fill="none"/>
        <circle cx="35" cy="11" r="2.6" fill="#d4884a"/>
        <circle cx="47" cy="11" r="2.6" fill="#d4884a"/>
        <path d="M27 25c-7-3-11 0-9 5 2 4 7 3 10 0Zm28 0c7-3 11 0 9 5-2 4-7 3-10 0Z" fill="#ffe07d"/>
        <path d="M32 42v25h18V42Z" fill="#ffe07d"/>
        <circle cx="38" cy="52" r="3.4" fill="#e09452" stroke="none"/>
        <circle cx="45" cy="60" r="2.8" fill="#e09452" stroke="none"/>
        <circle cx="36" cy="62" r="2.2" fill="#e09452" stroke="none"/>
        <ellipse cx="41" cy="32" rx="14.5" ry="12.5" fill="#ffe07d"/>
        <ellipse cx="41" cy="37" rx="11" ry="7.2" fill="#fff2d6"/>
        <path d="M54 35c5-6 12-7 14-2-3 5-9 6-14 2Z" fill="#8ad881"/>
        <path d="M55 35l10-1" stroke="#5ca856" stroke-width="1.5"/>
      </g>
      <circle cx="34.5" cy="29.5" r="2.2" fill="${INK}"/>
      <circle cx="47.5" cy="29.5" r="2.2" fill="${INK}"/>
      <circle cx="35.2" cy="28.8" r=".8" fill="#fff"/>
      <circle cx="48.2" cy="28.8" r=".8" fill="#fff"/>
      <circle cx="38" cy="35.5" r="1.1" fill="#c7834c"/>
      <circle cx="44" cy="35.5" r="1.1" fill="#c7834c"/>
      <path d="M38 39.2q3 2.5 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="31" cy="35.5" rx="2.4" ry="1.4" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="51" cy="35.5" rx="2.4" ry="1.4" fill="#ff9eb8" opacity=".8"/>
    `,
  }),
  zhStatSticker({
    id: "zh-fawn",
    page: "zoo",
    name: ["Forest Fawn", "花环梅花鹿"],
    target: 30,
    tilt: -2.2,
    statKey: "roundsCompleted",
    icon: "🦌",
    zhLabel: "冒险",
    enLabel: "Rounds",
    zhHint: remaining => `再完成 ${remaining} 轮中文大冒险，花环梅花鹿就会跑过来！`,
    enHint: remaining => `finish ${remaining} more Mandarin rounds to invite the Forest Fawn!`,
    unlockedNote: ["Earned by finishing 30 Mandarin rounds!", "中文模式完成 30 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M31 23c-3-6-7-8-9-6m3 3-3-6m27 9c3-6 7-8 9-6m-3 3 3-6" fill="none" stroke="#9e6d4b" stroke-width="2.4"/>
        <path d="M27 32c-8-4-12 1-9 6 3 4 9 2 11-1Zm26 0c8-4 12 1 9 6-3 4-9 2-11-1Z" fill="#efb47e"/>
        <ellipse cx="40" cy="56" rx="15" ry="11" fill="#efb47e"/>
        <circle cx="32" cy="54" r="2.2" fill="#fff7e2" stroke="none"/>
        <circle cx="38" cy="59" r="2" fill="#fff7e2" stroke="none"/>
        <circle cx="47" cy="55" r="2.2" fill="#fff7e2" stroke="none"/>
        <ellipse cx="40" cy="37" rx="15" ry="13" fill="#efb47e"/>
        <ellipse cx="40" cy="42.5" rx="8.5" ry="5.5" fill="#fff5e4" stroke="none"/>
        <circle cx="32" cy="24" r="3.5" fill="#ffa2be"/>
        <circle cx="40" cy="22" r="3.8" fill="#ffe16b"/>
        <circle cx="48" cy="24" r="3.5" fill="#92dec0"/>
      </g>
      <circle cx="33.5" cy="36.5" r="2.2" fill="${INK}"/>
      <circle cx="46.5" cy="36.5" r="2.2" fill="${INK}"/>
      <circle cx="34.2" cy="35.8" r=".8" fill="#fff"/>
      <circle cx="47.2" cy="35.8" r=".8" fill="#fff"/>
      <ellipse cx="40" cy="40.5" rx="2.3" ry="1.6" fill="#6b4b3e"/>
      <path d="M37 43.5q3 2.4 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="29.5" cy="41" rx="2.5" ry="1.5" fill="#ff9bb6" opacity=".8"/>
      <ellipse cx="50.5" cy="41" rx="2.5" ry="1.5" fill="#ff9bb6" opacity=".8"/>
    `,
  }),
  zhStarSticker({
    id: "zh-mushroom",
    page: "zoo",
    name: ["Mushroom House", "森林蘑菇小屋"],
    target: 1050,
    tilt: 1.7,
    zhVerb: "点亮森林蘑菇小屋",
    enVerb: "build the Mushroom House",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 64h48" stroke="#7ac278" stroke-width="4.5"/>
        <path d="M25 40h30v23q0 3-3 3H28q-3 0-3-3Z" fill="#fff4dd"/>
        <path d="M35 66V52a5 5 0 0 1 10 0v14Z" fill="#e6a66c"/>
        <circle cx="42" cy="59" r="1.2" fill="#ffe47a" stroke="none"/>
        <circle cx="50" cy="51" r="3.5" fill="#98defc"/>
        <path d="M13 42c0-17 12-27 27-27s27 10 27 27c0 4-4 5-10 4H23c-6 1-10 0-10-4Z" fill="#ff7d8e"/>
        <circle cx="27" cy="29" r="4.5" fill="#fffaf2" stroke="none"/>
        <circle cx="45" cy="23" r="5" fill="#fffaf2" stroke="none"/>
        <circle cx="56" cy="34" r="3.8" fill="#fffaf2" stroke="none"/>
        <circle cx="22" cy="38" r="2.6" fill="#fffaf2" stroke="none"/>
        <rect x="52" y="16" width="6.5" height="10" rx="2" fill="#ffe08c"/>
      </g>
      <circle cx="58" cy="11" r="2.4" fill="#fff" opacity=".9"/>
      <circle cx="62" cy="7.5" r="1.8" fill="#fff" opacity=".85"/>
      <circle cx="30" cy="49" r="1.4" fill="${INK}"/>
      <circle cx="35.5" cy="49" r="1.4" fill="${INK}"/>
      <path d="M31.2 51.5q1.5 1.5 3 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
    `,
  }),

  // ── Page 4: Classic China · Relics (锦绣中国 · 丝路与古迹) ───────────
  zhStarSticker({
    id: "zh-greatwall",
    page: "china-heritage",
    name: ["Great Wall", "万里长城"],
    target: 1250,
    tilt: -2.0,
    zhVerb: "登上万里长城烽火台",
    enVerb: "climb the Great Wall",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 47c8-11 14-17 23-11 7-14 20-21 30-8 7 8 10 20 11 31-4 7-17 12-34 12S13 68 7 62Z" fill="#91b397"/>
        <path d="M8 53c10-2 14-15 28-12 14 3 25-6 31-9l5 24c-4 8-17 13-34 13S13 66 7 62Z" fill="#b4d3a6" stroke="none"/>
        <path d="M9 60c7-12 19-16 31-14 11 2 14-4 14-14l9-2c3 16-6 28-22 26-10-2-18 3-24 10Z" fill="#f2dfc3"/>
        <path d="M9 60v-6l4-4v3l4-3v-4l5-2v3l5-2v-4l5-1v4l5-1v-3l5 1v4c7 1 11-5 12-13l4 3c-1 11-8 16-17 15-13-2-24 2-32 10Z" fill="#dad2bc"/>
        <path d="M16 66v-6l4-4v3l4-3v-3l5-2v3l5-1v-4h5v4l5 1v-4h5v3l4-2v-3l4-2v3l3-3v-4l4-4c0 12-10 22-22 20-11-2-18 4-24 9Z" fill="#c4b59f"/>
        <path d="M47 23h19v18l-9 5-10-5Z" fill="#e6d6bb"/>
        <path d="m57 25 9-2v18l-9 5Z" fill="#c8b9a3"/>
        <path d="M45 26q3-3 4-8h13q1 5 6 6l-11 4Z" fill="#777f91"/>
        <path d="M50 39v-6a2 2 0 0 1 4 0v7Zm10-6v-3l3-1v3Z" fill="#685867" stroke="none"/>
        <path d="m22 62 3-1m6-3h3m11 0h3" fill="none" stroke="#a19082" stroke-width="1.2"/>
      </g>
      <path d="M15 25c-3 0-4-3-2-5 1-2 4-2 5-1 2-3 6-3 8 0 3 0 4 4 1 6Z" fill="#fffdf8" stroke="${INK}" stroke-width="1.4"/>
    `,
  }),
  zhStatSticker({
    id: "zh-flyinghorse",
    page: "china-heritage",
    name: ["Flying Horse", "马踏飞燕"],
    target: 25,
    tilt: 2.2,
    statKey: "bestStreak",
    icon: "🐎",
    zhLabel: "连对",
    enLabel: "Streak",
    zhHint: () => "中文模式一口气连续答对 25 题，就能唤醒国宝马踏飞燕！",
    enHint: () => "get a 25-answer streak in Mandarin to earn the Bronze Flying Horse!",
    unlockedNote: ["Earned with a 25-answer Mandarin streak!", "中文模式连续答对 25 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M43 63q-4-3-2-6c1-2 5-2 6 0l2 2-3 1 2 3c7-2 15-1 19 0l-15 4c-5 2-10 1-13-1l-8 1c1-3 5-4 12-4Z" fill="#75bba8"/>
        <path d="M46 64c4-4 10-7 15-8-2 4-5 7-10 9" fill="#98cfb6"/>
        <path d="M49 44c-2 5-3 9-1 13l-5 1-3 5 5 1 3-4 5-1c1-1 1-3 0-5l3-9Z" fill="#5c9c8d"/>
        <path d="M30 43c0 4-2 7-4 10l6 5 4-1-1-4-3 1-2-2 6-6Z" fill="#60a291"/>
        <path d="M54 34c5-4 6-10 10-11 2-1 4 1 7-1-1 5-4 6-7 5l-6 11Z" fill="#6db49e"/>
        <path d="M27 45c-2-3-2-8 1-13l4-9-7 5c-3 1-6-1-5-4l1-3 8-5 5-1 3-5 2 6c5 3 4 11 2 17 5 2 13-2 18 2 4 3 4 8 2 12l7 5 4-1 1 4-6 2-11-7-4-3c-6 2-15 1-20-2l-3 3-11 3-4 5-5 1 4-7 11-4Z" fill="#8bc9b2"/>
        <path d="M38 20q4 4 1 10c-2 4-3 9-1 13m18-4q3 2 1 6" fill="none" stroke="#5a9c8c" stroke-width="1.4"/>
        <path d="M22 24q2 1 4-1" fill="none" stroke-width="1.2"/>
      </g>
      <circle cx="32.5" cy="19.5" r="1.45" fill="${INK}"/>
      <circle cx="44" cy="57.5" r=".85" fill="${INK}"/>
      <path d="m14 31 1.2 2.9 2.9 1.1-2.9 1.1-1.2 2.9-1.1-2.9-2.9-1.1 2.9-1.1Zm45-19 1 2.1 2.2.9-2.2.9-1 2.1-.9-2.1-2.2-.9 2.2-.9Z" fill="#ffe086"/>
    `,
  }),
  zhStarSticker({
    id: "zh-tiantan",
    page: "china-heritage",
    name: ["Temple of Heaven", "北京天坛"],
    target: 1450,
    tilt: -1.8,
    zhVerb: "点亮北京天坛祈年殿",
    enVerb: "visit the Temple of Heaven",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 61q0-5 31-5t31 5v5q-31 7-62 0Z" fill="#e3dfee"/>
        <path d="M14 55q0-5 26-5t26 5v5q-26 6-52 0Z" fill="#f0edf4"/>
        <path d="M19 50q0-5 21-5t21 5v4q-21 5-42 0Z" fill="#fffaf0"/>
        <path d="m34 51-5 17q11 3 22 0l-5-17Z" fill="#fffaf0"/>
        <path d="M35 56h10m-12 5h14m-15 4h16" fill="none" stroke="#b5aec5" stroke-width="1.1"/>
        <path d="M24 39h32v11q-16 3-32 0Z" fill="#d96f79"/>
        <path d="M28 28h24v9H28Zm4-8h16v7H32Z" fill="#61b4b7"/>
        <path d="M16 39c8-2 12-6 14-8h20c2 2 6 6 14 8-14 5-34 5-48 0Z" fill="#527fbf"/>
        <path d="M21 29c7-2 11-6 12-8h14c1 2 5 6 12 8-10 4-28 4-38 0Z" fill="#648fd0"/>
        <path d="M26 20c7-3 9-7 13-10h2c4 3 6 7 13 10-8 4-20 4-28 0Z" fill="#6e9bd8"/>
        <path d="M33 15h14m-17 10h20m-23 10h26" fill="none" stroke="#a6c2ea" stroke-width="1.15"/>
        <circle cx="40" cy="9" r="2.6" fill="#ffe086"/>
        <path d="M29 44v5m22-5v5m-15 2v-7h8v7" fill="none" stroke="#7f4e61" stroke-width="1.55"/>
        <path d="M12 63l13 2m30 0 13-2M17 57l12 2m22 0 12-2" fill="none" stroke="#c0b9cd" stroke-width="1.1"/>
      </g>
    `,
  }),
  zhStatSticker({
    id: "zh-terracotta",
    page: "china-heritage",
    name: ["Terracotta Buddy", "西安兵马俑"],
    target: 400,
    tilt: 2.1,
    statKey: "totalSolved",
    icon: "🛡️",
    zhLabel: "答对",
    enLabel: "Solved",
    zhHint: remaining => `中文模式累计再答对 ${remaining} 道题，就能遇见 Q 版兵马俑！`,
    enHint: remaining => `solve ${remaining} more Mandarin equations to meet the Terracotta Buddy!`,
    unlockedNote: ["Earned by solving 400 Mandarin equations!", "中文模式累计答对 400 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M33 40h14l3 4c11 1 16 7 18 16l1 5q-29 7-58 0l1-5c2-9 7-15 18-16Z" fill="#c89371"/>
        <path d="m33 42 7 5 7-5 4 4-11 9-11-8Z" fill="#e4b593"/>
        <path d="m18 49 13-4 9 7 9-7 13 4-3 7-5-1v13q-14 2-28 0V55l-5 1Z" fill="#b67e61"/>
        <path d="m24 50 7-2m18 0 7 2m-29 7h26m-26 5h26m-22-8v14m9-12v12m9-14v14" fill="none" stroke="#805747" stroke-width="1.25"/>
        <path d="M43 17c-2-5 0-9 5-9s6 4 4 8l-4 5" fill="#986852"/>
        <path d="M27 28c-4-2-7 0-5 5 1 3 4 4 6 2m25-7c4-2 7 0 5 5-1 3-4 4-6 2" fill="#d3a17d"/>
        <path d="M25 27c0-9 6-14 15-14s15 5 15 14l-2 9c-2 5-6 8-13 8s-11-3-13-8Z" fill="#e6b898"/>
        <path d="M25 27c-1-10 5-14 14-14 10 0 15 3 16 14-7-1-10-4-12-8-4 4-10 7-18 8Z" fill="#986852"/>
      </g>
      <path d="M31 29q2-1.5 4 0m10 0q2-1.5 4 0m-9 1.5-1 3h2m-4 5q3 1.5 6 0" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M33 36q4-3 7-1 3-2 7 1" fill="none" stroke="#895c4b" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M29 55h1m5 0h1m8 0h1m5 0h1m-22 5h1m5 0h1m8 0h1m5 0h1m-22 5h1m5 0h1m8 0h1m5 0h1" fill="none" stroke="#e4b593" stroke-width="1.25" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "zh-dunhuang",
    page: "china-heritage",
    name: ["Crescent Lake", "敦煌月牙泉"],
    target: 1650,
    tilt: -2.2,
    zhVerb: "解锁丝路敦煌月牙泉",
    enVerb: "explore Dunhuang Crescent Lake",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="40" cy="40" r="32" fill="#fff1cb"/>
        <circle cx="55" cy="22" r="6" fill="#ffd47e" stroke="none"/>
        <path d="M8 43c8-5 13-19 22-17 8 1 11 8 18 9 5 1 10-1 16-5 3 3 7 8 8 13-2 17-16 29-32 29S10 60 8 43Z" fill="#eeb56e"/>
        <path d="M8 44c8-1 19-8 31-3 10 4 18 0 28-4l5 6c-2 17-16 29-32 29S10 60 8 44Z" fill="#f8cc86"/>
        <path d="M14 52c9-3 18-5 29-5-14 3-9 12-22 14" fill="none" stroke="#db9a5c" stroke-width="1.2"/>
        <path d="M26 58c12 1 26-2 28-8 1-3-4-6-12-7 17-1 25 4 21 12-4 8-23 10-37 3Z" fill="#6fb9c7"/>
        <path d="M22 58q10 2 21-1m-3-13 7 1" fill="none" stroke="#83a271" stroke-width="1.7"/>
        <path d="M20 55v-8h7v-7h3v-7h5v7h3v7h7v8Z" fill="#f5dbad"/>
        <path d="M27 34q4-2 5.5-5 1.5 3 5.5 5Zm-4 7q6-2 7-5h5q1 3 7 5Zm-6 7q5-3 6-6h19q1 3 6 6Z" fill="#a96b65"/>
        <path d="M30 55v-4q2.5-3 5 0v4m-9-4v2m13-2v2" fill="none" stroke="#83616b" stroke-width="1.3"/>
        <path d="M49 60q6-1 8-3" fill="none" stroke="#c7e4e5" stroke-width="1.3"/>
      </g>
    `,
  }),
  zhStatSticker({
    id: "zh-potala",
    page: "china-heritage",
    name: ["Potala Palace", "布达拉宫"],
    target: 600,
    tilt: 1.9,
    statKey: "totalSolved",
    icon: "🏔️",
    zhLabel: "答对",
    enLabel: "Solved",
    zhHint: remaining => `中文模式累计再答对 ${remaining} 道题，就能打卡雪域布达拉宫！`,
    enHint: remaining => `solve ${remaining} more Mandarin equations to visit the Potala Palace!`,
    unlockedNote: ["Earned by solving 600 Mandarin equations!", "中文模式累计答对 600 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="m7 62 9-12 12-5 16-3 18 8 11 12c-7 7-18 9-33 9S14 69 7 62Z" fill="#b8a8ad"/>
        <path d="m9 62 15-6 8 1 5-5 11 1 5 5 16 4c-6 5-17 7-29 7S17 67 9 62Z" fill="#d2bdba" stroke="none"/>
        <path d="M30 48v-9h3V23h6v-4h9v3h8l3 29H29Z" fill="#b86a67"/>
        <path d="M34 26h21v4H34Zm-2 9h25v3H32Z" fill="#874e5a" stroke="none"/>
        <path d="M35 22h6l-1-3h-4Zm7-4h8l-2-3h-4Zm9 4h7l-2-3h-4Z" fill="#f6cb75" stroke-width="1.15"/>
        <path d="M11 55l2-8h6v-6h7v-5h7l-2 20-14 5Zm43-18h8v5h6l1 14-9 4-10-3Z" fill="#fff8e9"/>
        <path d="M18 59q10-1 15-5l9-9 9 1q-3 7-12 11c-6 3-13 3-17 6Z" fill="#f4e5d1"/>
        <path d="M38 29v2m6-2v2m6-2v2m-12 8v2m6-2v2m6-2v2m-34 9v2m7-8v2m5-6v2m-5 6v2m34-9v2m6-1v2m-7 4v2m7-2v2" fill="none" stroke="#725762" stroke-width="1.6"/>
        <path d="M13 28c-3 0-4-3-2-5 1-1 3-2 5-1 2-3 6-3 8 0 3 0 4 4 1 6Z" fill="#fffdf8" stroke-width="1.25"/>
      </g>
    `,
  }),

  // ── Page 5: Classic China · Scenery (锦绣中国 · 山河与名胜) ──────────
  zhStatSticker({
    id: "zh-westlake",
    page: "china-scenery",
    name: ["Three Pools, West Lake", "西湖三潭印月"],
    target: 100,
    tilt: -2.1,
    statKey: "lagoonSolved",
    icon: "🌕",
    zhLabel: "泻湖",
    enLabel: "Lagoon",
    zhHint: remaining => `在「月光泻湖」再答对 ${remaining} 题，就能点亮杭州西湖三潭印月！`,
    enHint: remaining => `solve ${remaining} more in Moonlight Lagoon for Three Pools Mirroring the Moon at West Lake!`,
    unlockedNote: ["Earned with 100 Moonlight Lagoon answers!", "在月光泻湖答对 100 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="49" cy="17" r="8.5" fill="#ffe58d"/>
        <path d="M8 44c7-2 11-8 16-8 7 0 12 5 18 5 7 0 11-6 17-6 5 0 10 5 13 8v4H8Z" fill="#a6b9ce"/>
        <path d="M7 45q14-2 33 0t33-2v14c-4 10-17 15-33 15S11 67 7 57Z" fill="#82c4d4"/>
        <path d="M13 49h10m27 1h15M11 55h5m16 6h9m25-5h4M30 66h10" fill="none" stroke="#c6ebec" stroke-width="1.3"/>
        <path d="M47 53h6m-6 3h4m-3 3h2m-10-8h3M16 61h10m-8 3h7m-5 3h3m31-2h11m-9 3h6" fill="none" stroke="#ffe39a" stroke-width="1.6"/>
        <g transform="translate(40 48) scale(.66)">${WEST_LAKE_PAGODA}</g>
        <g transform="translate(21 57) scale(.91)">${WEST_LAKE_PAGODA}</g>
        <g transform="translate(59 61)">${WEST_LAKE_PAGODA}</g>
      </g>
      <path d="m19 19 1 2.7 2.7 1-2.7 1-1 2.7-1-2.7-2.7-1 2.7-1Z" fill="#ffd777"/>
      <circle cx="31" cy="16" r="1.2" fill="#ffd777"/>
    `,
  }),
  zhStarSticker({
    id: "zh-guilin",
    page: "china-scenery",
    name: ["Guilin Karst", "桂林山水"],
    target: 1900,
    tilt: 2.0,
    zhVerb: "乘竹筏游桂林山水",
    enVerb: "float down Guilin River",
    art: `
      <g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 48c5-5 6-18 10-22 3-3 5 0 7 7l3 7c3-7 3-23 9-26 6-3 7 9 10 16 3 6 6 7 8 12 4-4 4-13 8-13 5 0 5 13 9 18v10c-7 8-17 13-32 13S15 66 8 57Z" fill="#9ed3b6"/>
        <path d="M12 47c3-8 3-16 7-19-1 7 2 14 6 20m4-1c4-8 6-20 8-30 2 11 5 22 12 30m8 1c2-5 5-9 6-16 2 6 3 11 6 15" fill="#73b69c" stroke="none"/>
        <path d="M8 47q17 0 28 2t36-2v10c-7 8-17 13-32 13S15 66 8 57Z" fill="#94cfd7"/>
        <path d="M12 52q7 1 14 0m26 1q8 1 15-1m-38 13h12m15-5 7-1" fill="none" stroke="#d0eceb" stroke-width="1.5"/>
        <path d="m26 56 19-4 11 3-22 6Z" fill="#e5bd7b"/>
        <path d="m28 57 20-4m-17 6 21-5" fill="none" stroke="#9e7757" stroke-width="1"/>
        <path d="m49 55 6-14" fill="none" stroke="#785c54" stroke-width="1.25"/>
        <path d="m40 51-2 5m5-5 2 3m-2-7 4 2 6-3" fill="none" stroke-width="1.35"/>
        <path d="M38 51v-4q2-3 6-2v6Z" fill="#668baa" stroke-width="1.25"/>
        <circle cx="42" cy="43" r="2.6" fill="#f6d7b7" stroke-width="1.1"/>
        <path d="M36 42q3-5 7-6l4 5Z" fill="#ffe090" stroke-width="1.3"/>
      </g>
    `,
  }),
  zhStarSticker({
    id: "zh-huangshan",
    page: "china-scenery",
    name: ["Welcome Pine", "黄山迎客松"],
    target: 2150,
    tilt: -1.9,
    zhVerb: "邂逅云海黄山迎客松",
    enVerb: "greet the Huangshan Welcome Pine",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 61 15 34l9-9 9 19 11 6-9 17H12Z" fill="#b8a9a4"/>
        <path d="m17 53 6-17 4 16 8 6" fill="none" stroke="#938898" stroke-width="1.25"/>
        <path d="M44 63l6-15 5-3 3 6 5-10 5 7 4 16Z" fill="#a5b5cb"/>
        <path d="M22 61c4-6 7-14 8-23l1-11 5-5m-5 18c7-5 18-6 31-3m-30-4c9-6 14-12 24-10m-30 31-6 6m6-4 5 5" fill="none" stroke="#725552" stroke-width="3.3"/>
        <path d="M17 24c1-4 7-6 11-6 3-5 8-6 13-3 4-2 9-1 12 2 5 0 9 3 10 6-6 3-15 3-22 1-6 3-14 2-24 0Z" fill="#7abb88"/>
        <path d="M39 37c3-5 9-6 14-5 2-3 8-2 11 0 4 0 7 3 8 6-10 3-23 2-33-1Z" fill="#8ec595"/>
        <path d="M10 64c1-4 6-5 9-4 3-4 10-4 13 0 5-2 10-1 13 3 4-5 11-6 15-2 5-2 11 0 11 5-11 7-45 8-59 2-2-1-2-2-2-4Z" fill="#fffdf8"/>
      </g>
      <path d="M26 22q7-4 13-3m11 17q6-2 12 0" fill="none" stroke="#c6e7aa" stroke-width="1.25" stroke-linecap="round"/>
    `,
  }),
  zhStatSticker({
    id: "zh-yellowcrane",
    page: "china-scenery",
    name: ["Yellow Crane Tower", "武汉黄鹤楼"],
    target: 120,
    tilt: 2.2,
    statKey: "subSolved",
    icon: "🏯",
    zhLabel: "减法",
    enLabel: "Minus",
    zhHint: remaining => `中文模式再答对 ${remaining} 道减法题，就能飞上武汉黄鹤楼！`,
    enHint: remaining => `solve ${remaining} more Mandarin subtractions for Yellow Crane Tower!`,
    unlockedNote: ["Earned with 120 Mandarin subtractions!", "中文模式答对 120 道减法题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 65q7-6 13-5h33q7 0 13 5-10 7-30 7T11 65Z" fill="#8fc2a1"/>
        <path d="M17 64v-4h46v4q-23 5-46 0Z" fill="#e9d5ba"/>
        <path d="M23 63V48h3V39h3v-9h3v-9h16v9h3v9h3v9h3v15Z" fill="#b56664"/>
        <path d="M35 23v36m10-36v36M29 48v12m22-12v12" stroke="#edaa83" stroke-width="1.15"/>
        <path d="M27 20q4 3 7-1l6-9 6 9q3 4 7 1-1 4-13 4t-13-4Z" fill="#f9cc74"/>
        <path d="M24 29q4 3 9-1h14q5 4 9 1-2 4-16 4t-16-4Z" fill="#f9cc74"/>
        <path d="M20 39q6 3 11-1h18q5 4 11 1-2 5-20 5t-20-5Z" fill="#f9cc74"/>
        <path d="M17 49q6 3 12-1h22q6 4 12 1-2 5-23 5t-23-5Z" fill="#f9cc74"/>
        <path d="M12 59q6 4 13-2h30q7 6 13 2-2 6-28 6t-28-6Z" fill="#f9cc74"/>
        <circle cx="40" cy="10" r="2" fill="#f9cc74"/>
      </g>
      <path d="M60 21q-4-4-3-9 5 1 8 5l3-2 4 1-4 2q-2 6-11 5Z" fill="#fff9ed" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="m61 22-4 1-2-1 4-2Z" fill="#686176"/>
    `,
  }),
  zhStarSticker({
    id: "zh-orientalpearl",
    page: "china-scenery",
    name: ["Oriental Pearl", "上海东方明珠"],
    target: 2400,
    tilt: -2.0,
    zhVerb: "点亮上海东方明珠塔",
    enVerb: "light up the Oriental Pearl Tower",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 7v7" fill="none"/>
        <path d="M39 12h2l2 14h-6Z" fill="#f5e5ed"/>
        <path d="M35 27h10l1 40H34Z" fill="#c2c9df"/>
        <path d="M37 35q3 2 6 0m-6 6q3 2 6 0m-3 17v9" fill="none" stroke="#8292b1" stroke-width="1.4"/>
        <path d="m32 51-12 16h5l12-14Zm16 0 12 16h-5L43 53Z" fill="#b3bed7"/>
        <circle cx="40" cy="18" r="2.9" fill="#f694b7"/>
        <circle cx="40" cy="28" r="7" fill="#ee85ae"/>
        <path d="M34 30q6 3 12 0" fill="none" stroke="#ffd2e1" stroke-width="1.45"/>
        <circle cx="40" cy="52" r="10" fill="#e87ba8"/>
        <path d="M31 55q9 4 18 0m-14-8q3-3 7-2" fill="none" stroke="#ffd5e6" stroke-width="1.65"/>
        <path d="M15 67h50" stroke="#7ab8ce" stroke-width="2.5"/>
      </g>
      <path d="m21 21 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ffe066"/>
      <path d="m59 27 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#92d8f8"/>
    `,
  }),
  zhStatSticker({
    id: "zh-taishan",
    page: "china-scenery",
    name: ["Mount Tai Sunrise", "泰山日出"],
    target: 55,
    tilt: 1.8,
    statKey: "roundsCompleted",
    icon: "🌅",
    zhLabel: "冒险",
    enLabel: "Rounds",
    zhHint: remaining => `再完成 ${remaining} 轮中文大冒险，就能看泰山日出云海！`,
    enHint: remaining => `finish ${remaining} more Mandarin rounds to see the Mount Tai Sunrise!`,
    unlockedNote: ["Earned by finishing 55 Mandarin rounds!", "中文模式完成 55 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="40" cy="40" r="32" fill="#f8c6ae"/>
        <circle cx="52" cy="33" r="9.5" fill="#ffdd88"/>
        <path d="M9 43c7-1 11-6 16-6s8 4 13 5 11-2 17-1 10 2 16 1c-1 17-15 30-31 30S11 59 9 43Z" fill="#adabc8"/>
        <path d="M10 46c13-3 21 2 31 2s20-5 30-2c-1 5-2 8-4 10-9-1-13 3-22 2s-12-3-20-2-9 1-13 0Z" fill="#fff3eb" stroke="none"/>
        <path d="M13 56c4-4 10-4 14-2s9 2 13 0m7 7c8 0 11-4 19-3" fill="none" stroke="#ddd6e5" stroke-width="1.3"/>
        <path d="m12 56 8-9 8-4 17-6 3 2-6 5-11 7-3 9-2 8c-6-3-11-7-14-12Z" fill="#827d98"/>
        <path d="m14 54 13-4 8-7 10-4m-18 12-6 10" fill="none" stroke="#c5b4be" stroke-width="1.2"/>
      </g>
      <path d="M32 22h7m-19 8h13m26-8h5" fill="none" stroke="#fff0ca" stroke-width="1.25" stroke-linecap="round"/>
    `,
  }),

  // ── Page 6: Dreamy Aquarium (梦幻海洋馆) ─────────────────────────────
  zhStarSticker({
    id: "zh-whale",
    page: "aquarium",
    name: ["Baby Whale", "喷水小鲸鱼"],
    target: 2700,
    tilt: -2.2,
    zhVerb: "去海洋馆看喷水小鲸鱼",
    enVerb: "splash with the Baby Whale",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 27c0-7-5-11-10-10m10 10c0-7 5-11 10-10" fill="none" stroke="#78cdf7" stroke-width="3"/>
        <circle cx="29" cy="17" r="2.2" fill="#9ce0ff" stroke="none"/>
        <circle cx="51" cy="17" r="2.2" fill="#9ce0ff" stroke="none"/>
        <path d="M40 16c-3-3-6-1-5 2 1 2 5 4 5 4s4-2 5-4c1-3-2-5-5-2Z" fill="#ff98b8" stroke-width="1.6"/>
        <path d="M59 47c4-7 10-10 12-6 1 4-2 7-7 9 5 2 7 6 4 9-3 2-8 0-11-5Z" fill="#6bbce8"/>
        <path d="M13 47c0-13 11-21 25-21 15 0 24 8 24 20 0 11-9 18-24 18-15 0-25-7-25-17Z" fill="#82cdf5"/>
        <path d="M16 53c7 5 21 6 33 1-3 7-11 10-19 10-8 0-13-4-14-11Z" fill="#fffdf6" stroke="none"/>
        <path d="M16 53c8 4 21 5 33 1" fill="none"/>
      </g>
      <circle cx="26.5" cy="43.5" r="2.5" fill="${INK}"/>
      <circle cx="27.3" cy="42.6" r=".9" fill="#fff"/>
      <ellipse cx="29.5" cy="48.5" rx="3" ry="1.8" fill="#ffa0bc" opacity=".85"/>
      <path d="M18 48q4 2.8 8 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "zh-dolphin",
    page: "aquarium",
    name: ["Happy Dolphin", "跃圈小海豚"],
    target: 3000,
    tilt: 2.3,
    zhVerb: "看海洋馆跃圈小海豚表演",
    enVerb: "cheer for the Happy Dolphin",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="44" cy="40" rx="19" ry="22" fill="none" stroke="#ffca5c" stroke-width="4.2"/>
        <path d="M14 48c3-16 17-25 32-23 11 1 17 8 20 15 3 1 5 3 4 5-2 2-6 2-9 1-4 5-10 8-17 9-4 5-10 7-13 4 0-3 2-5 4-6-6 0-12-1-16-4-4 3-8 4-9 1 0-3 2-5 4-6Z" fill="#8cd6f8"/>
        <path d="M35 26c1-6 6-8 10-6-2 3-2 6 0 8Z" fill="#6bbce8"/>
        <path d="M23 47c10 4 23 3 32-3-5 6-14 9-23 8-4 0-7-2-9-5Z" fill="#fffdf8" stroke="none"/>
        <path d="M14 63q7-3 14 0t14 0 14 0 12 0" fill="none" stroke="#6ec5f0" stroke-width="2.4"/>
      </g>
      <circle cx="53" cy="36.5" r="2.2" fill="${INK}"/>
      <circle cx="53.7" cy="35.8" r=".8" fill="#fff"/>
      <ellipse cx="51" cy="41" rx="2.6" ry="1.5" fill="#ffa0bc" opacity=".85"/>
      <path d="M57 41.5q3 1.5 6 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
    `,
  }),
  zhStatSticker({
    id: "zh-sealion",
    page: "aquarium",
    name: ["Playful Sea Lion", "顶球小海狮"],
    target: 80,
    tilt: -1.8,
    statKey: "roundsCompleted",
    icon: "🦭",
    zhLabel: "冒险",
    enLabel: "Rounds",
    zhHint: remaining => `再完成 ${remaining} 轮中文大冒险，顶球小海狮就会为你鼓掌！`,
    enHint: remaining => `finish ${remaining} more Mandarin rounds to watch the Sea Lion balance its ball!`,
    unlockedNote: ["Earned by finishing 80 Mandarin rounds!", "中文模式完成 80 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="40" cy="18" r="9.5" fill="#ff94aa"/>
        <path d="M40 8.5a9.5 9.5 0 0 1 9.5 9.5H40Z" fill="#ffe169"/>
        <path d="M40 18h-9.5a9.5 9.5 0 0 0 9.5 9.5Z" fill="#8ad8f8"/>
        <circle cx="40" cy="18" r="9.5" fill="none"/>
        <path d="M24 63c-7 0-11-3-9-7 2-3 7-3 11-1l3-17c1-8 6-12 11-12s10 4 11 12l3 17c4-2 9-2 11 1 2 4-2 7-9 7Z" fill="#a8c3d9"/>
        <path d="M31 63c1-11 4-18 9-18s8 7 9 18Z" fill="#edf4fa" stroke="none"/>
        <ellipse cx="40" cy="34" rx="5.5" ry="3.5" fill="#edf4fa"/>
        <ellipse cx="40" cy="31.5" rx="2.2" ry="1.5" fill="${INK}"/>
      </g>
      <circle cx="34.5" cy="35" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="35" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="34.4" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="34.4" r=".7" fill="#fff"/>
      <ellipse cx="31.5" cy="39" rx="2.4" ry="1.4" fill="#ffa0bc" opacity=".8"/>
      <ellipse cx="48.5" cy="39" rx="2.4" ry="1.4" fill="#ffa0bc" opacity=".8"/>
      <path d="M37.5 39q2.5 2 5 0M32 34l-6-1m6 3.5-6 1M48 34l6-1m-6 3.5 6 1" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "zh-jellyfish",
    page: "aquarium",
    name: ["Glowing Jellyfish", "发光小水母"],
    target: 3300,
    tilt: 2.1,
    zhVerb: "点亮水母墙发光小水母",
    enVerb: "meet the Glowing Jellyfish",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M27 44c-3 8 3 13 0 21m9-20c-2 8 2 14-1 22m8-22c2 8-2 14 1 22m9-21c3 8-3 13 0 21" fill="none" stroke="#c3a4f7" stroke-width="3.2"/>
        <path d="M18 41c0-14 10-25 22-25s22 11 22 25c0 4-4 6-8 4-4 3-9 3-14 0-5 3-10 3-14 0-4 2-8 0-8-4Z" fill="#f7b3de"/>
        <path d="M25 28c3-5 8-8 14-8" fill="none" stroke="#fff" stroke-width="2.6" opacity=".75"/>
      </g>
      <circle cx="33.5" cy="33" r="2.2" fill="${INK}"/>
      <circle cx="46.5" cy="33" r="2.2" fill="${INK}"/>
      <circle cx="34.2" cy="32.3" r=".8" fill="#fff"/>
      <circle cx="47.2" cy="32.3" r=".8" fill="#fff"/>
      <path d="M37 37q3 2.5 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="29.5" cy="36.5" rx="2.6" ry="1.5" fill="#ff7ea8" opacity=".75"/>
      <ellipse cx="50.5" cy="36.5" rx="2.6" ry="1.5" fill="#ff7ea8" opacity=".75"/>
      <circle cx="17" cy="21" r="2.4" fill="#9ee0ff"/>
      <circle cx="64" cy="24" r="1.9" fill="#ffe169"/>
    `,
  }),
  zhStatSticker({
    id: "zh-penguin",
    page: "aquarium",
    name: ["Cozy Penguin", "围巾小企鹅"],
    target: 1000,
    tilt: -2.0,
    statKey: "totalSolved",
    icon: "🐧",
    zhLabel: "答对",
    enLabel: "Solved",
    zhHint: remaining => `中文模式累计再答对 ${remaining} 道题，就能抱走围巾小企鹅！`,
    enHint: remaining => `solve ${remaining} more Mandarin equations to adopt the Cozy Penguin!`,
    unlockedNote: ["Earned by solving 1000 Mandarin equations!", "中文模式累计答对 1000 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="32" cy="64" rx="6" ry="3.5" fill="#ffb057"/>
        <ellipse cx="48" cy="64" rx="6" ry="3.5" fill="#ffb057"/>
        <path d="M21 43c-6 3-8 10-4 13 3 2 7-1 8-5m34-8c6 3 8 10 4 13-3 2-7-1-8-5" fill="#5e7699"/>
        <path d="M22 44c0-17 7-28 18-28s18 11 18 28c0 12-7 19-18 19s-18-7-18-19Z" fill="#6b85ab"/>
        <path d="M28 45c0-11 5-19 12-19s12 8 12 19c0 9-5 15-12 15s-12-6-12-15Z" fill="#fffdf9" stroke="none"/>
        <rect x="24" y="38" width="32" height="7" rx="3.5" fill="#ff849d"/>
        <path d="M46 44l4 11h-6l-2-11Z" fill="#ff849d"/>
        <path d="m36 33 4 4 4-4Z" fill="#ffb552"/>
      </g>
      <circle cx="33.5" cy="30" r="2.2" fill="${INK}"/>
      <circle cx="46.5" cy="30" r="2.2" fill="${INK}"/>
      <circle cx="34.2" cy="29.3" r=".8" fill="#fff"/>
      <circle cx="47.2" cy="29.3" r=".8" fill="#fff"/>
      <ellipse cx="30" cy="34" rx="2.5" ry="1.4" fill="#ffa3bc" opacity=".85"/>
      <ellipse cx="50" cy="34" rx="2.5" ry="1.4" fill="#ffa3bc" opacity=".85"/>
    `,
  }),
  zhStarSticker({
    id: "zh-turtle",
    page: "aquarium",
    name: ["Sea Turtle", "微笑小海龟"],
    target: 3600,
    tilt: 1.9,
    zhVerb: "和海底隧道微笑小海龟同游",
    enVerb: "swim with the Sea Turtle",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 49c-7 4-9 10-5 13 4 2 10-2 12-7Zm30 1c7 4 9 10 5 13-4 2-10-2-12-7Z" fill="#9ae09a"/>
        <path d="M54 36c6-5 14-3 15 4 1 6-5 11-13 10Z" fill="#9ae09a"/>
        <path d="M16 47c0-15 10-24 22-24s22 9 22 24Z" fill="#63bd84"/>
        <path d="M27 33h22l5 13H22Z" fill="#82d69f" stroke="#459464" stroke-width="1.7"/>
        <path d="M14 47h48c0 5-5 8-24 8s-24-3-24-8Z" fill="#ffe999"/>
      </g>
      <circle cx="62" cy="39.5" r="2.1" fill="${INK}"/>
      <circle cx="62.7" cy="38.8" r=".7" fill="#fff"/>
      <ellipse cx="60" cy="43.8" rx="2.4" ry="1.4" fill="#ffa0bc" opacity=".85"/>
      <path d="M62 45.2q3 1.8 5 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="19" cy="24" r="2.6" fill="#9ce0ff"/>
      <circle cx="26" cy="18" r="1.8" fill="#9ce0ff"/>
    `,
  }),

  // ── Page 7: Jiangnan Water Town (江南古镇) ───────────────────────────
  zhStarSticker({
    id: "zh-umbrella",
    page: "jiangnan",
    name: ["Oil-Paper Umbrella", "绘花油纸伞"],
    target: 3950,
    tilt: -2.3,
    zhVerb: "撑起江南绘花油纸伞",
    enVerb: "open the Oil-Paper Umbrella",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 16v45c0 4-5 5-7 2" fill="none" stroke="#b57d4b" stroke-width="3.2"/>
        <path d="M13 42c4-16 15-24 27-24s23 8 27 24c-6-3-11-3-14 0-5-3-9-3-13 0-4-3-8-3-13 0-3-3-8-3-14 0Z" fill="#ffd9e2"/>
        <path d="M40 18 26 42m14-24v24m0-24 14 24" stroke="#f09bb3" stroke-width="1.6"/>
        <circle cx="27" cy="32" r="3.4" fill="#ff84a3" stroke="none"/>
        <circle cx="52" cy="31" r="3.8" fill="#ff84a3" stroke="none"/>
        <circle cx="40" cy="25" r="2.6" fill="#ffe16e" stroke="none"/>
        <path d="M35 55v7" stroke="#ff7a92" stroke-width="2.4"/>
        <circle cx="35" cy="54" r="2" fill="#ffe066" stroke-width="1.4"/>
      </g>
      <circle cx="35.5" cy="34" r="1.6" fill="${INK}"/>
      <circle cx="44.5" cy="34" r="1.6" fill="${INK}"/>
      <path d="M38 36.8q2 1.8 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="32.5" cy="36" rx="2" ry="1.1" fill="#ff8fb0" opacity=".8"/>
      <ellipse cx="47.5" cy="36" rx="2" ry="1.1" fill="#ff8fb0" opacity=".8"/>
    `,
  }),
  zhStarSticker({
    id: "zh-tanghulu",
    page: "jiangnan",
    name: ["Tanghulu", "冰糖葫芦"],
    target: 4300,
    tilt: 2.4,
    zhVerb: "咬一口亮晶晶冰糖葫芦",
    enVerb: "taste sweet Tanghulu",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M23 66 56 16" stroke="#d49e66" stroke-width="3.6"/>
        <circle cx="52" cy="22" r="9.5" fill="#ff6b7c"/>
        <circle cx="43" cy="36" r="10.2" fill="#ff7888"/>
        <circle cx="33" cy="51" r="10.5" fill="#ff6b7c"/>
        <path d="M48 18q3-2 6 0m-14 14q3-2 6 0m-14 15q3-2 6 0" fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"/>
        <path d="M35 61c-5-2-7 1-5 5 3 2 6 0 7-3m3-1c4-2 7 1 5 5-3 2-6 0-7-3" fill="#ffe06e" stroke-width="1.6"/>
      </g>
      <circle cx="40" cy="35" r="1.6" fill="${INK}"/>
      <circle cx="46.5" cy="37" r="1.6" fill="${INK}"/>
      <path d="M41 39q2 2 4.5.5" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="37.8" cy="37.5" rx="1.8" ry="1" fill="#ffc4d1"/>
      <ellipse cx="48.2" cy="39.8" rx="1.8" ry="1" fill="#ffc4d1"/>
      <path d="m22 25 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ffe066"/>
      <path d="m62 42 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffe066"/>
    `,
  }),
  zhStatSticker({
    id: "zh-bridge",
    page: "jiangnan",
    name: ["Stone Arch Bridge", "小桥流水"],
    target: 110,
    tilt: -1.7,
    statKey: "roundsCompleted",
    icon: "🌉",
    zhLabel: "冒险",
    enLabel: "Rounds",
    zhHint: remaining => `再完成 ${remaining} 轮中文大冒险，就能漫步江南小桥流水！`,
    enHint: remaining => `finish ${remaining} more Mandarin rounds to stroll the Jiangnan Bridge!`,
    unlockedNote: ["Earned by finishing 110 Mandarin rounds!", "中文模式完成 110 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="13" y="25" width="18" height="20" fill="#fffdf8"/>
        <path d="M10 26 22 17l12 9Z" fill="#6b748c"/>
        <rect x="49" y="25" width="18" height="20" fill="#fffdf8"/>
        <path d="M46 26 58 17l12 9Z" fill="#6b748c"/>
        <rect x="10" y="51" width="60" height="14" rx="7" fill="#92dcf5"/>
        <path d="M12 52c8-15 48-15 56 0H54c-4-9-24-9-28 0Z" fill="#e6dfd5"/>
        <path d="M18 45q22-11 44 0" fill="none" stroke="#c9bfb2" stroke-width="2.4"/>
        <path d="M22 59q8 2.5 16 0t18 0" fill="none" stroke="#fff" stroke-width="1.8" opacity=".85"/>
      </g>
      <circle cx="36" cy="40.5" r="1.4" fill="${INK}"/>
      <circle cx="44" cy="40.5" r="1.4" fill="${INK}"/>
      <path d="M38.2 42.8q1.8 1.5 3.6 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="19" y="33" width="5" height="6" rx="1" fill="#ffd978" stroke="${INK}" stroke-width="1.4"/>
      <rect x="56" y="33" width="5" height="6" rx="1" fill="#ffd978" stroke="${INK}" stroke-width="1.4"/>
    `,
  }),
  zhStarSticker({
    id: "zh-wupeng",
    page: "jiangnan",
    name: ["Wupeng Boat", "乌篷小木船"],
    target: 4650,
    tilt: 2.1,
    zhVerb: "摇着乌篷小木船逛古镇",
    enVerb: "row the Wupeng Boat",
    art: `
      <g stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 55q7-2 14 0t15 0 14 0 14 0M26 62q6-2 13 0t15 0" fill="none" stroke="#83cbd6" stroke-width="2"/>
        <path d="M22 44c0-7 5-13 9-13h12c6 0 9 6 9 13Z" fill="#65657b"/>
        <path d="M28 44c1-7 4-11 8-13m4 13c1-7 4-11 7-12" fill="none" stroke="#8e8aa0" stroke-width="1.2"/>
        <path d="M43 44c0-6 4-11 8-11s9 4 10 10Z" fill="#717184"/>
        <path d="M48 44q1-7 5-10" fill="none" stroke="#a1a0a9" stroke-width="1.2"/>
        <path d="M15 43v-3q2-3 5-1l2 6Z" fill="#a486b1" stroke-width="1.25"/>
        <circle cx="18" cy="36" r="2.6" fill="#f6d7b7" stroke-width="1.1"/>
        <path d="M10 41q15 6 30 5 20-1 30-7-4 13-30 14-24 1-30-12Z" fill="#78646a"/>
        <path d="M12 43q15 6 28 5 18-1 28-7" fill="none" stroke="#e4b17e" stroke-width="1.5"/>
        <path d="m21 40-8 18" fill="none" stroke="#9a745f" stroke-width="1.9"/>
        <path d="M13 36q3-7 6-8l6 7Z" fill="#f4ce91" stroke-width="1.3"/>
      </g>
    `,
  }),
  zhStatSticker({
    id: "zh-lotus",
    page: "jiangnan",
    name: ["Jiangnan Lotus", "江南粉荷花"],
    target: 220,
    tilt: -2.1,
    statKey: "lagoonSolved",
    icon: "🪷",
    zhLabel: "泻湖",
    enLabel: "Lagoon",
    zhHint: remaining => `在「月光泻湖」再答对 ${remaining} 题，就能绽放江南粉荷花！`,
    enHint: remaining => `solve ${remaining} more in Moonlight Lagoon to bloom the Jiangnan Lotus!`,
    unlockedNote: ["Earned with 220 Moonlight Lagoon answers!", "在月光泻湖答对 220 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="40" cy="56" rx="27" ry="10" fill="#81d48a"/>
        <path d="M40 56 64 52" stroke="#5aa864" stroke-width="1.8"/>
        <path d="M22 49c-6-8-4-19 5-21 5 4 9 12 9 21Z" fill="#ffb8ce"/>
        <path d="M58 49c6-8 4-19-5-21-5 4-9 12-9 21Z" fill="#ffb8ce"/>
        <path d="M29 51c-6-12-2-25 11-31 13 6 17 19 11 31Z" fill="#ff96b8"/>
        <ellipse cx="40" cy="44" rx="9" ry="7" fill="#ffe16e"/>
      </g>
      <circle cx="36.5" cy="43" r="1.7" fill="${INK}"/>
      <circle cx="43.5" cy="43" r="1.7" fill="${INK}"/>
      <path d="M38 46q2 2 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="33.8" cy="45.2" rx="1.9" ry="1.1" fill="#ff84a8" opacity=".8"/>
      <ellipse cx="46.2" cy="45.2" rx="1.9" ry="1.1" fill="#ff84a8" opacity=".8"/>
      <circle cx="21" cy="56" r="2.2" fill="#cbf0ff"/>
    `,
  }),
  zhStarSticker({
    id: "zh-lantern",
    page: "jiangnan",
    name: ["Town Lantern", "古镇红灯笼"],
    target: 5000,
    tilt: 2.0,
    zhVerb: "点亮古镇温暖红灯笼",
    enVerb: "light the Town Lantern",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 10v7" stroke="#d99a26" stroke-width="2.6"/>
        <ellipse cx="40" cy="36" rx="22" ry="17" fill="#ff6f7d"/>
        <ellipse cx="40" cy="36" rx="13" ry="17" fill="#ff8591"/>
        <rect x="30" y="16" width="20" height="5.5" rx="2.5" fill="#ffe066"/>
        <rect x="30" y="51" width="20" height="5.5" rx="2.5" fill="#ffe066"/>
        <path d="M40 56.5v11m-4-9-2 8m10-8 2 8" stroke="#ff7a88" stroke-width="2.4"/>
        <circle cx="40" cy="59" r="2.4" fill="#ffe066" stroke-width="1.5"/>
      </g>
      <circle cx="34.5" cy="34.5" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="34.5" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="33.8" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="33.8" r=".7" fill="#fff"/>
      <path d="M37 39q3 2.5 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="30.5" cy="38" rx="2.5" ry="1.4" fill="#ffd2dc"/>
      <ellipse cx="49.5" cy="38" rx="2.5" ry="1.4" fill="#ffd2dc"/>
    `,
  }),

  // ── Page 8: Space × Science Museum (星际漫游 · 科技馆) ───────────────
  zhStarSticker({
    id: "zh-astrocat",
    page: "space-tech",
    name: ["Astro Cat", "宇航小猫"],
    target: 5400,
    tilt: -2.2,
    zhVerb: "和宇航小猫一起漫步太空",
    enVerb: "launch with the Astro Cat",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M27 50h26l3 15H24Z" fill="#eef4fc"/>
        <rect x="34" y="54" width="12" height="7" rx="2" fill="#92d8f8"/>
        <circle cx="40" cy="34" r="19" fill="#d9f0ff"/>
        <path d="M27 32 25 20l9 6h12l9-6-2 12c2 13-28 13-26 0Z" fill="#ffd37d"/>
        <path d="m28 23 5 4-4 3Zm24 0-5 4 4 3Z" fill="#ffa3b5" stroke="none"/>
        <path d="M27 25q5-6 13-6" fill="none" stroke="#fff" stroke-width="2.5" opacity=".85"/>
        <path d="M23 52c-5 2-6 7-3 9 3 2 6-1 6-4m31-5c5 2 6 7 3 9-3 2-6-1-6-4" fill="#eef4fc"/>
      </g>
      <circle cx="34.5" cy="34.5" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="34.5" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="33.9" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="33.9" r=".7" fill="#fff"/>
      <path d="M37 38q1.5 1.8 3 0 1.5 1.8 3 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="31" cy="37.5" rx="2.2" ry="1.3" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="49" cy="37.5" rx="2.2" ry="1.3" fill="#ff9eb8" opacity=".8"/>
      <path d="m62 16 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ffe066"/>
    `,
  }),
  zhStatSticker({
    id: "zh-spacerocket",
    page: "space-tech",
    name: ["Adventure Rocket", "冒险小火箭"],
    target: 220,
    tilt: 2.3,
    statKey: "subSolved",
    icon: "🚀",
    zhLabel: "减法",
    enLabel: "Minus",
    zhHint: remaining => `中文模式再答对 ${remaining} 道减法题，就能发射宇宙冒险小火箭！`,
    enHint: remaining => `solve ${remaining} more Mandarin subtractions to launch the Adventure Rocket!`,
    unlockedNote: ["Earned with 220 Mandarin subtractions!", "中文模式答对 220 道减法题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M34 55c-2 8 3 13 6 14 3-1 8-6 6-14Z" fill="#ff9e68"/>
        <path d="M37 56c0 5 2 8 3 9 1-1 3-4 3-9Z" fill="#ffe46b" stroke="none"/>
        <path d="M28 45 17 55l12 2Zm24 0 11 10-12 2Z" fill="#ff8fab"/>
        <path d="M40 11c11 8 14 23 12 44H28C26 34 29 19 40 11Z" fill="#fffaf5"/>
        <path d="M32 21c5-6 11-6 16 0-5 2-11 2-16 0Z" fill="#ff8fab"/>
        <circle cx="40" cy="35" r="7.5" fill="#8fd8f8"/>
        <path d="M36 31q3-2 6 0" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/>
      </g>
      <circle cx="37.5" cy="35" r="1.4" fill="${INK}"/>
      <circle cx="42.5" cy="35" r="1.4" fill="${INK}"/>
      <path d="M38.5 37.8q1.5 1.5 3 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="m18 22 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ffe066"/>
      <path d="m62 28 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#c7a9f7"/>
    `,
  }),
  zhStarSticker({
    id: "zh-saturn",
    page: "space-tech",
    name: ["Donut Planet", "甜甜圈星球"],
    target: 5800,
    tilt: -2.0,
    zhVerb: "发现甜甜圈光环星球",
    enVerb: "discover the Donut Planet",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 47c-4-7 10-18 29-22 19-4 32 0 28 8" fill="none" stroke="#ffe16e" stroke-width="6.5"/>
        <circle cx="40" cy="40" r="18" fill="#c5a6f7"/>
        <path d="M24 34c9-3 23-3 32 0M23 44c10 3 24 3 34 0" fill="none" stroke="#e2d1ff" stroke-width="3"/>
        <path d="M12 47c4 7 22 7 38 2 16-5 24-12 19-16" fill="none" stroke="${INK}" stroke-width="9"/>
        <path d="M12 47c4 7 22 7 38 2 16-5 24-12 19-16" fill="none" stroke="#ff9ec0" stroke-width="5.2"/>
      </g>
      <circle cx="34.5" cy="36.5" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="36.5" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="35.9" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="35.9" r=".7" fill="#fff"/>
      <path d="M37.5 40.5q2.5 2.2 5 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="30.5" cy="39.5" rx="2.4" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49.5" cy="39.5" rx="2.4" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <path d="m18 19 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ffe066"/>
    `,
  }),
  zhStatSticker({
    id: "zh-ufo",
    page: "space-tech",
    name: ["Bubble UFO", "泡泡小飞碟"],
    target: 40,
    tilt: 2.1,
    statKey: "bestStreak",
    icon: "🛸",
    zhLabel: "连对",
    enLabel: "Streak",
    zhHint: () => "中文模式一口气连续答对 40 题，就能召唤泡泡小飞碟！",
    enHint: () => "get a 40-answer streak in Mandarin to summon the Bubble UFO!",
    unlockedNote: ["Earned with a 40-answer Mandarin streak!", "中文模式连续答对 40 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M29 48 21 66h38l-8-18Z" fill="#fff3b0" opacity=".75" stroke="none"/>
        <path d="M24 38c0-11 7-18 16-18s16 7 16 18Z" fill="#b5ecff"/>
        <circle cx="40" cy="31" r="6.5" fill="#9ae09a"/>
        <ellipse cx="40" cy="42" rx="26" ry="9" fill="#c7a9f7"/>
        <circle cx="24" cy="42" r="2.6" fill="#ffe066"/>
        <circle cx="40" cy="44" r="2.8" fill="#ff94b6"/>
        <circle cx="56" cy="42" r="2.6" fill="#8ce0b3"/>
      </g>
      <circle cx="37.5" cy="30.5" r="1.4" fill="${INK}"/>
      <circle cx="42.5" cy="30.5" r="1.4" fill="${INK}"/>
      <path d="M38.5 33.2q1.5 1.4 3 0" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="m40 54 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ff9ec0"/>
    `,
  }),
  zhStatSticker({
    id: "zh-robot",
    page: "space-tech",
    name: ["Science Bot", "科技馆小机器人"],
    target: 1500,
    tilt: -1.9,
    statKey: "totalSolved",
    icon: "🤖",
    zhLabel: "答对",
    enLabel: "Solved",
    zhHint: remaining => `中文模式累计再答对 ${remaining} 道题，科技馆小机器人就会来牵手！`,
    enHint: remaining => `solve ${remaining} more Mandarin equations to meet the Science Bot!`,
    unlockedNote: ["Earned by solving 1500 Mandarin equations!", "中文模式累计答对 1500 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 18v-6" stroke="${INK}" stroke-width="2.2"/>
        <circle cx="40" cy="11" r="3" fill="#ffe066"/>
        <rect x="23" y="18" width="34" height="22" rx="9" fill="#a8e0ff"/>
        <rect x="28" y="23" width="24" height="12" rx="5" fill="#463f59"/>
        <rect x="25" y="42" width="30" height="20" rx="7" fill="#fffdf8"/>
        <path d="M40 56c-5-3-6-7-3-9 2-1 3 .4 3 1.2 0-.8 1-2.2 3-1.2 3 2 2 6-3 9Z" fill="#ff7fa3" stroke-width="1.5"/>
        <path d="M25 47c-6-2-9-7-7-10m37 10c6 1 9 5 7 9" fill="none" stroke="#89c9f0" stroke-width="4.2"/>
        <rect x="31" y="62" width="6" height="5" rx="2" fill="#89c9f0"/>
        <rect x="43" y="62" width="6" height="5" rx="2" fill="#89c9f0"/>
      </g>
      <circle cx="35" cy="29" r="2.2" fill="#8ef2d8"/>
      <circle cx="45" cy="29" r="2.2" fill="#8ef2d8"/>
      <path d="M38 31.5q2 1.8 4 0" fill="none" stroke="#ffe066" stroke-width="1.6" stroke-linecap="round"/>
    `,
  }),
  zhStarSticker({
    id: "zh-telescope",
    page: "space-tech",
    name: ["Star Telescope", "天文望远镜"],
    target: 6500,
    tilt: 1.8,
    zhVerb: "用科技馆天文望远镜看星星",
    enVerb: "stargaze with the Telescope",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M38 45 25 66m13-21 13 21m-13-21v20" fill="none" stroke="#7c8ab5" stroke-width="3.2"/>
        <g transform="rotate(-24 40 36)">
          <rect x="18" y="29" width="38" height="14" rx="5" fill="#92d8f8"/>
          <rect x="51" y="27" width="11" height="18" rx="4" fill="#ffe066"/>
          <rect x="14" y="32" width="7" height="8" rx="2.5" fill="#ff9ec0"/>
        </g>
        <circle cx="38" cy="45" r="4" fill="#ffe066"/>
      </g>
      <circle cx="33" cy="36" r="1.5" fill="${INK}"/>
      <circle cx="40" cy="33.5" r="1.5" fill="${INK}"/>
      <path d="M35.5 37.8q1.8 1.4 3.5-.5" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="m63 14 1.4 3.5 3.5 1.4-3.5 1.4-1.4 3.5-1.4-3.5-3.5-1.4 3.5-1.4Z" fill="#ffe066"/>
      <path d="m18 17 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ff9ec0"/>
    `,
  }),
];
