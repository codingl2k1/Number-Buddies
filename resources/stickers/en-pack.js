// English-exclusive Sticker Book pack: 4 European Adventure pages (24 pure-vector kawaii stickers)
// featuring Sweden, Netherlands, France, Germany & Spain landmarks, culture, and myths.

const INK = "#3c354a";

const WINDMILL_SAIL = `
  <path d="M0 0v-23h6v17L0 0Z" fill="#b77766"/>
  <path d="M2-19h4m-4 4h4m-4 4h4m-4 4h4" fill="none" stroke="#ffd9a8" stroke-width="1.05"/>
`;

export const EN_PAGES = [
  {
    id: "eu-landmarks",
    album: "en",
    number: 1,
    title: ["Storybook Landmarks", "欧陆童话地标"],
    subtitle: ["Towers, castles & canal roofs", "铁塔、莱茵古堡与运河小屋"],
    accent: "#eb9660",
    tabBg: "#fff0e3",
  },
  {
    id: "eu-crafts",
    album: "en",
    number: 2,
    title: ["Yummy & Folk Crafts", "欧陆美食与手作"],
    subtitle: ["Dala horse, clogs, jamón & treats", "达拉木马、木鞋、火腿与甜点"],
    accent: "#e87ea1",
    tabBg: "#ffe8f0",
  },
  {
    id: "eu-culture",
    album: "en",
    number: 3,
    title: ["Cozy Culture", "城市漫游与民俗"],
    subtitle: ["Bikes, cuckoo clocks & playful bulls", "花篮单车、布谷鸟钟与西班牙斗牛"],
    accent: "#49b59e",
    tabBg: "#e3f7f2",
  },
  {
    id: "eu-myths",
    album: "en",
    number: 4,
    title: ["Myths & Legends", "欧陆神话与传说"],
    subtitle: ["Tomte, gargoyles, Lorelei & magic", "汤姆特精灵、小石像鬼与罗蕾莱"],
    accent: "#8f7ce8",
    tabBg: "#eeeaff",
  },
];

function enStarSticker({id, page, name, country, target, tilt, enVerb, zhVerb, art}) {
  return {
    id,
    album: "en",
    page,
    country,
    name,
    kind: "stars",
    target,
    tilt,
    value: track => track.stars,
    progressText: (current, goal) => `⭐ ${current}/${goal}`,
    hint: (remaining, lang, {activeLanguage} = {}) => {
      if (lang === "zh") {
        const prefix = activeLanguage === "zh" ? "切换到英语模式，" : "";
        return `${prefix}在英语玩法中再收集 ${remaining} 颗星星，就能${zhVerb}！`;
      }
      const prefix = activeLanguage === "zh" ? "Switch to English mode and collect " : "Collect ";
      return `${prefix}${remaining} more English stars to ${enVerb}!`;
    },
    unlockedNote: [
      `Earned with ${target} English stars!`,
      `英语模式累计收集 ${target} 颗星星达成！`,
    ],
    art,
  };
}

function enStatSticker({id, page, name, country, target, tilt, statKey, icon, enLabel, zhLabel, enHint, zhHint, unlockedNote, art}) {
  return {
    id,
    album: "en",
    page,
    country,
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
        const prefix = activeLanguage === "zh" ? "切换到英语模式，" : "";
        return `${prefix}${zhHint(remaining)}`;
      }
      const prefix = activeLanguage === "zh" ? "In English mode, " : "";
      return `${prefix}${enHint(remaining)}`;
    },
    unlockedNote,
    art,
  };
}

export const EN_STICKERS = [
  // ── Page 1: Storybook Landmarks ──────────────────────────────────────
  enStarSticker({
    id: "en-eiffel",
    page: "eu-landmarks",
    country: "FR",
    name: ["Eiffel Tower", "巴黎埃菲尔铁塔"],
    target: 100,
    tilt: -2.2,
    enVerb: "visit the Eiffel Tower in France",
    zhVerb: "点亮法国巴黎埃菲尔铁塔",
    art: `
      <g stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 7v7" fill="none"/>
        <path d="M37 13h6c1 22 4 36 20 54H51c-1-7-4-13-11-13s-10 6-11 13H17c16-18 19-32 20-54Z" fill="#e4b687"/>
        <path d="m37 20 6 5-7 6 8 6-10 6m9-23-6 5 7 6-8 6 10 6m-11-1 13 6m-3-6-13 6M27 54l3 5-9 5m32-10-3 5 9 5" fill="none" stroke="#a7766d" stroke-width="1.2"/>
        <path d="M36 14h8v4h-8Zm-4 24h16v4H32Zm-5 10h26v5H27Z" fill="#f7d49e"/>
        <path d="M14 33c-3 0-4-3-2-5 1-2 4-2 5-1 2-3 6-3 7 1 3 0 3 4 1 5Z" fill="#fffdf8" stroke-width="1.4"/>
        <path d="M55 24c-2 0-3-2-2-4 1-2 3-2 4-1 1-2 5-2 6 1 2 0 3 3 0 4Z" fill="#fffdf8" stroke-width="1.4"/>
      </g>
      <path d="m61 34 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#f4a6bc"/>
    `,
  }),
  enStarSticker({
    id: "en-windmill",
    page: "eu-landmarks",
    country: "NL",
    name: ["Dutch Windmill", "荷兰大风车"],
    target: 200,
    tilt: 2.1,
    enVerb: "spin the Dutch Windmill",
    zhVerb: "转动荷兰大风车",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 63q6-8 17-6h29q10 0 16 6-6 6-31 7T9 63Z" fill="#a8cba2"/>
        <path d="M26 62 31 31h18l5 31Z" fill="#d7b387"/>
        <path d="m45 32 5 29h4l-5-30Z" fill="#ad8b7d" stroke="none"/>
        <path d="M28 32q3-12 12-14 9 2 12 14Z" fill="#756b80"/>
        <path d="M36 63V53a4 4 0 0 1 8 0v10Z" fill="#849e8b"/>
        <g transform="translate(40 30) rotate(39)">
          ${WINDMILL_SAIL}
          <g transform="rotate(90)">${WINDMILL_SAIL}</g>
          <g transform="rotate(180)">${WINDMILL_SAIL}</g>
          <g transform="rotate(270)">${WINDMILL_SAIL}</g>
          <circle r="3.5" fill="#ffe09a"/>
        </g>
        <path d="M17 63v-7m0 0q-4-2-3-6l3 2 3-2q1 4-3 6Z" fill="#ee8ba1" stroke-width="1.3"/>
        <path d="M63 63v-7m0 0q-4-2-3-6l3 2 3-2q1 4-3 6Z" fill="#f9c470" stroke-width="1.3"/>
      </g>
    `,
  }),
  enStarSticker({
    id: "en-rhinecastle",
    page: "eu-landmarks",
    country: "DE",
    name: ["Rhine River Castle", "德国莱茵河心堡"],
    target: 320,
    tilt: -1.9,
    enVerb: "sail to Pfalzgrafenstein Castle on the Rhine",
    zhVerb: "乘船打卡德国莱茵河心古堡（普法尔茨堡）",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 60q4-7 19-7h29q14 0 18 7-5 10-33 10T7 60Z" fill="#88c7da"/>
        <path d="M13 59q10-9 32-7 13-1 23 6-12 6-31 6-16 0-24-5Z" fill="#9b9ba9"/>
        <path d="M33 40V23h16v17Z" fill="#fff8e9"/>
        <path d="M32 23c0-6 3-9 7-10v-3h4v3c4 1 7 4 7 10Z" fill="#6a6d89"/>
        <path d="M41 9V6m-3 22v2m7-2v2" fill="none"/>
        <path d="M17 43 32 37l28 3v16l-29 6-14-5Z" fill="#fff5e5"/>
        <path d="m17 43 14 4v15l-14-5Z" fill="#c98075"/>
        <path d="m16 43 13 4 33-6-4-6-33 2Z" fill="#777589"/>
        <path d="M19 44v-6l3-5 3 5v8Zm10 2v-8l3-6 3 6v7Zm25-5v-8l3-6 3 6v7Z" fill="#fff8eb"/>
        <path d="m18 38 4-7 4 7Zm10 0 4-8 4 8Zm25-5 4-8 4 8Z" fill="#696982"/>
        <path d="m17 49 14 4 29-6m-24 3v4m6-5v3m6-4v3m6-4v3m-31-1v3" fill="none" stroke="#ac6d69" stroke-width="1.3"/>
        <path d="M13 63h8m6 4h22m8-4h10" fill="none" stroke="#d5f1f4" stroke-width="1.4"/>
      </g>
    `,
  }),
  enStatSticker({
    id: "en-sagrada",
    page: "eu-landmarks",
    country: "ES",
    name: ["Sagrada Familia", "西班牙圣家堂"],
    target: 12,
    tilt: 2.3,
    statKey: "bestStreak",
    icon: "🌈",
    enLabel: "Streak",
    zhLabel: "英语连对",
    enHint: () => "get 12 answers right in a row to build Spain's Sagrada Familia!",
    zhHint: () => "一口气连续答对 12 题，就能点亮西班牙圣家堂！",
    unlockedNote: ["Earned with a 12-answer English streak!", "英语模式连续答对 12 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 66c2-7 3-24 4-42h5c1 12 2 24 4 35 2-12 3-28 4-44h5l4 44 4-44h5c1 16 2 32 4 44 2-11 3-23 4-35h5c1 18 2 35 4 42Z" fill="#dfb58d"/>
        <path d="m19 25-2-4 3.5-3 3.5 3-2 4Zm13-9-2-5 3.5-3 3.5 3-2 5Zm13 0-2-5 3.5-3 3.5 3-2 5Zm13 9-2-4 3.5-3 3.5 3-2 4Z" fill="#d68f90"/>
        <path d="M19 30h3m-3 5h3m-3 5h4m-4 5h4m9-25h3m-3 5h3m-3 5h3m-3 5h3m-3 5h3m10-20h3m-3 5h3m-3 5h3m-3 5h3m-3 5h3m10-10h3m-3 5h3m-4 5h4m-4 5h4" fill="none" stroke="#896875" stroke-width="1.25"/>
        <path d="M19 66q3-15 10-19 6-3 11-15 5 12 11 15 7 4 10 19Z" fill="#f4d3ac"/>
        <path d="M25 66v-5q1-4 5-7 4 3 4 7v5Zm10 0V55q1-6 5-9 4 3 5 9v11Zm11 0v-5q0-4 4-7 4 3 5 7v5Z" fill="#8d7888"/>
        <path d="M38 43q-1-3 2-5 3 2 2 5Z" fill="#80ac88" stroke-width="1.15"/>
        <path d="M12 67h56" stroke-width="2"/>
      </g>
    `,
  }),
  enStarSticker({
    id: "en-gamlastan",
    page: "eu-landmarks",
    country: "SE",
    name: ["Gamla Stan Houses", "瑞典老城彩色屋"],
    target: 450,
    tilt: -2.0,
    enVerb: "stroll Stockholm's Gamla Stan in Sweden",
    zhVerb: "漫步瑞典斯德哥尔摩彩色老城",
    art: `
      <g stroke="${INK}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 66V31h3q4-9 9-4l5 2v37Z" fill="#87a9a3"/>
        <path d="M26 66V26h3v-5h4v-5h4v-5h5v5h4v5h4v5h3v40Z" fill="#d57e78"/>
        <path d="M53 66V29h3v-7q0-6 5-6t6 6v7h4v37Z" fill="#e9b779"/>
        <path d="M26 29h27M9 34h17m27-3h18" fill="none" stroke="#f7ddac" stroke-width="1.45"/>
        <path d="M13 39h4v5h-4Zm6 0h4v5h-4Zm-6 10h4v5h-4Zm6 0h4v5h-4ZM33 33h5v5h-5Zm9 0h5v5h-5ZM33 42h5v5h-5Zm9 0h5v5h-5ZM33 51h5v5h-5Zm9 0h5v5h-5ZM57 36h4v5h-4Zm6 0h4v5h-4Zm-6 10h4v5h-4Zm6 0h4v5h-4Z" fill="#fff1c7" stroke="#635765" stroke-width="1.05"/>
        <path d="M36 24h8m-7-5h6m-15 21h1m-1 9h1m20-9h1m-1 9h1m9-25h4" fill="none" stroke="#fae4bf" stroke-width="1.35"/>
        <path d="M14 66v-6h6v6m17 0v-6a3 3 0 0 1 6 0v6m16 0v-8h6v8" fill="#71617a" stroke-width="1.3"/>
        <path d="M8 67h64" stroke="#a89c99" stroke-width="2"/>
      </g>
    `,
  }),
  enStatSticker({
    id: "en-canalhouse",
    page: "eu-landmarks",
    country: "NL",
    name: ["Canal House", "阿姆斯特丹运河屋"],
    target: 8,
    tilt: 1.8,
    statKey: "roundsCompleted",
    icon: "🏠",
    enLabel: "Rounds",
    zhLabel: "英语冒险",
    enHint: remaining => `finish ${remaining} more English rounds to unlock the Amsterdam Canal House!`,
    zhHint: remaining => `再完成 ${remaining} 轮英语大冒险，就能解锁阿姆斯特丹运河屋！`,
    unlockedNote: ["Earned by finishing 8 English rounds!", "英语模式完成 8 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24 61V28h4v-5h4v-5h5v-5h6v5h5v5h4v5h4v33Z" fill="#b78383"/>
        <path d="M38 14h4l5 4h-8l-4-2Z" fill="#8d7583"/>
        <path d="M28 33h24M28 45h24" fill="none" stroke="#e9bca7" stroke-width="1.4"/>
        <path d="M37 23h6v6h-6Zm-8 13h5v7h-5Zm8 0h6v7h-6Zm9 0h5v7h-5ZM29 48h5v7h-5Zm17 0h5v7h-5Z" fill="#fff0c4" stroke-width="1.15"/>
        <path d="M37 61V51q3-4 6 0v10Z" fill="#738f96"/>
        <path d="M18 61h44" fill="none" stroke="#827b8b" stroke-width="2.5"/>
        <path d="M11 65q6-2 14 0t15 0 15 0 14 0m-44 5q7-2 15 0t15 0" fill="none" stroke="#83cbd8" stroke-width="2.2"/>
      </g>
    `,
  }),

  // ── Page 2: Yummy & Folk Crafts ──────────────────────────────────────
  enStarSticker({
    id: "en-dalahorse",
    page: "eu-crafts",
    country: "SE",
    name: ["Dala Horse", "瑞典达拉木马"],
    target: 600,
    tilt: -2.1,
    enVerb: "paint Sweden's Dala Horse",
    zhVerb: "收集瑞典经典达拉彩绘木马",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 42c-5 0-8 5-6 9 3 1 6-1 8-4" fill="#ff6b78"/>
        <path d="M22 41c4-7 13-8 21-6l5-15c3-5 11-5 14 1 2 4-1 8-6 9l-2 10c4 5 5 11 4 22h-8l-1-12H32l-1 12h-8c-1-10 0-16-1-21Z" fill="#ff6b78"/>
        <path d="m49 20 3-6 4 5Z" fill="#ff6b78"/>
        <ellipse cx="37" cy="43" rx="9.5" ry="5.5" fill="#fffdf6" stroke="#5b9ee0" stroke-width="1.7"/>
        <circle cx="37" cy="43" r="3" fill="#ffe066" stroke="none"/>
        <circle cx="31" cy="43" r="1.6" fill="#7ed99b" stroke="none"/>
        <circle cx="43" cy="43" r="1.6" fill="#7ed99b" stroke="none"/>
        <path d="M46 27c-3-1-6 0-7 2m7 2c-3 0-6 1-7 3" fill="none" stroke="#ffe066" stroke-width="2"/>
      </g>
      <circle cx="56" cy="24.5" r="1.8" fill="${INK}"/>
      <circle cx="56.6" cy="24" r=".6" fill="#fff"/>
      <ellipse cx="55" cy="28" rx="2.1" ry="1.2" fill="#ffc2d1"/>
      <path d="M58 27.5q2 1.6 3.5 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
    `,
  }),
  enStarSticker({
    id: "en-clogs",
    page: "eu-crafts",
    country: "NL",
    name: ["Tulip Clogs", "荷兰郁金香木鞋"],
    target: 750,
    tilt: 2.2,
    enVerb: "plant tulips in Dutch Clogs",
    zhVerb: "解锁荷兰郁金香小木鞋",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M35 38V24m10 14V21" stroke="#62b56e" stroke-width="3"/>
        <path d="M27 25c0-7 4-11 8-6 4-5 8-1 8 6 0 5-4 8-8 8s-8-3-8-8Z" fill="#ff84a6"/>
        <path d="M38 22c0-7 4-11 8-6 4-5 8-1 8 6 0 5-4 8-8 8s-8-3-8-8Z" fill="#c7a4f7"/>
        <path d="M22 39h24c4 8 15 9 20 15 3 5-1 11-10 11H27c-10 0-14-7-12-16 1-6 4-10 7-10Z" fill="#ffe074"/>
        <path d="M26 39c3 6 12 6 17 0" fill="#d99a4e"/>
        <path d="M21 57h36" stroke="#f0a854" stroke-width="2.2"/>
      </g>
      <circle cx="31" cy="51" r="1.8" fill="${INK}"/>
      <circle cx="40" cy="51" r="1.8" fill="${INK}"/>
      <path d="M33.5 54q2 2 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="27.5" cy="53.5" rx="2.2" ry="1.2" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="43.5" cy="53.5" rx="2.2" ry="1.2" fill="#ff9eb8" opacity=".85"/>
    `,
  }),
  enStarSticker({
    id: "en-croissant",
    page: "eu-crafts",
    country: "FR",
    name: ["Smiling Croissant", "法国贝雷帽可颂"],
    target: 920,
    tilt: -2.0,
    enVerb: "bake a French Croissant",
    zhVerb: "烤出戴贝雷帽的法国可颂",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 54c-3-9 6-24 27-24s30 15 27 24c-4 5-11 4-15-2-7 5-17 5-24 0-4 6-11 7-15 2Z" fill="#f5bd6e"/>
        <path d="M25 34c-3 7-3 14 0 18m30-18c3 7 3 14 0 18" fill="none" stroke="#c9893a" stroke-width="2.2"/>
        <path d="M28 31c2-9 22-9 24 0-6 2-18 2-24 0Z" fill="#e86f86"/>
        <path d="M40 23v-4" stroke="#b54c62" stroke-width="2.4"/>
      </g>
      <circle cx="34.5" cy="42.5" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="42.5" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="41.9" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="41.9" r=".7" fill="#fff"/>
      <path d="M37.2 46q2.8 2.5 5.6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="30.5" cy="45.5" rx="2.5" ry="1.4" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49.5" cy="45.5" rx="2.5" ry="1.4" fill="#ff9eb8" opacity=".85"/>
    `,
  }),
  enStatSticker({
    id: "en-pretzel",
    page: "eu-crafts",
    country: "DE",
    name: ["Pretzel Buddy", "德国扭结面包"],
    target: 50,
    tilt: 2.0,
    statKey: "subSolved",
    icon: "🥨",
    enLabel: "Minus",
    zhLabel: "英语减法",
    enHint: remaining => `solve ${remaining} more English subtraction equations for the German Pretzel!`,
    zhHint: remaining => `再答对 ${remaining} 道英语减法题，就能尝到德国扭结面包！`,
    unlockedNote: ["Earned with 50 English subtractions!", "英语模式答对 50 道减法题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 25c-8-7-16-9-22-4-9 6-11 18-6 30 4 9 14 14 28 14s24-5 28-14c5-12 3-24-6-30-6-5-14-3-22 4Z
          M35 30c-7-7-13-8-16-1-3 5-2 11 0 15Z
          M45 30c7-7 13-8 16-1 3 5 2 11 0 15Z
          M25 48l15-11 15 11c-5 6-25 6-30 0Z" fill="#dc955b" fill-rule="evenodd"/>
        <path d="M36 33l8 7m-22 5-4 4m40-4 4 4" fill="none" stroke="#a86450" stroke-width="1.5"/>
      </g>
      <path d="m15 38 2 1m8-17 1 1m7 3 1 1m14 0 1-1m8-4 2 1m6 12 1 2M21 55l2 1m6 3 2 1m18 0 2-1m7-3 2-1" fill="none" stroke="#fff3d9" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="36" cy="56.5" r="1.35" fill="${INK}"/>
      <circle cx="44" cy="56.5" r="1.35" fill="${INK}"/>
      <path d="M38 59q2 2 4 0" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
    `,
  }),
  enStarSticker({
    id: "en-jamon",
    page: "eu-crafts",
    country: "ES",
    name: ["Spanish Jamón", "西班牙火腿"],
    target: 1100,
    tilt: -2.1,
    enVerb: "slice tasty Spanish Jamón",
    zhVerb: "解锁可爱的西班牙火腿",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="14" y="58" width="52" height="7" rx="3" fill="#d9a166"/>
        <path d="M23 58 27 45m30 13-3-18" stroke="#a66f3a" stroke-width="3.2"/>
        <path d="M16 44c2-13 18-17 31-12l16-11 4 4-13 14c-2 11-16 17-29 14-7-2-10-5-9-9Z" fill="#e6757e"/>
        <path d="M19 42c4-8 14-10 24-6-3 7-13 12-22 9-2-1-3-2-2-3Z" fill="#ffb8c2" stroke="none"/>
        <path d="M55 26c3-3 7-3 8 0-1 3-5 4-8 0Z" fill="#ffe066" stroke-width="1.6"/>
        <circle cx="62" cy="19" r="3.4" fill="#4f445c"/>
        <ellipse cx="52" cy="54" rx="4.5" ry="3.2" fill="#8fd67e"/>
        <circle cx="52" cy="54" r="1.4" fill="#ff6b7c" stroke="none"/>
      </g>
      <circle cx="29" cy="41.5" r="1.8" fill="${INK}"/>
      <circle cx="37" cy="42.5" r="1.8" fill="${INK}"/>
      <circle cx="29.6" cy="40.9" r=".6" fill="#fff"/>
      <circle cx="37.6" cy="41.9" r=".6" fill="#fff"/>
      <path d="M31 45.2q2.2 2 4.4.4" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="26" cy="44" rx="2" ry="1.1" fill="#ffd2dc"/>
      <ellipse cx="40" cy="45" rx="2" ry="1.1" fill="#ffd2dc"/>
    `,
  }),
  enStatSticker({
    id: "en-fika",
    page: "eu-crafts",
    country: "SE",
    name: ["Fika Cinnamon Bun", "瑞典肉桂卷"],
    target: 18,
    tilt: 1.9,
    statKey: "bestStreak",
    icon: "✨",
    enLabel: "Streak",
    zhLabel: "英语连对",
    enHint: () => "get 18 answers right in a row to enjoy Swedish Fika!",
    zhHint: () => "英语模式一口气连续答对 18 题，就能享用瑞典肉桂卷！",
    unlockedNote: ["Earned with an 18-answer English streak!", "英语模式连续答对 18 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M29 22c-2-4 2-7 0-10m11 9c-2-4 2-7 0-10m11 11c-2-4 2-7 0-10" fill="none" stroke="#c9b4d9" stroke-width="2.2"/>
        <ellipse cx="40" cy="57" rx="26" ry="9" fill="#92d8f8"/>
        <ellipse cx="40" cy="44" rx="22" ry="16" fill="#e8ab6d"/>
        <path d="M24 43c2-9 12-13 21-10 8 3 11 10 7 15-4 5-13 6-18 2-4-3-4-8 1-10 4-2 9 0 9 4" fill="none" stroke="#a66835" stroke-width="2.8"/>
        <circle cx="29" cy="34" r="1.9" fill="#fffdf8" stroke="none"/>
        <circle cx="48" cy="34" r="1.9" fill="#fffdf8" stroke="none"/>
        <circle cx="38" cy="31" r="1.9" fill="#fffdf8" stroke="none"/>
        <circle cx="54" cy="42" r="1.8" fill="#fffdf8" stroke="none"/>
      </g>
      <circle cx="34.5" cy="46.5" r="1.9" fill="${INK}"/>
      <circle cx="45.5" cy="46.5" r="1.9" fill="${INK}"/>
      <path d="M37.5 49.8q2.5 2.2 5 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="30.5" cy="49" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49.5" cy="49" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
    `,
  }),

  // ── Page 3: Cozy Culture ─────────────────────────────────────────────
  enStarSticker({
    id: "en-bicycle",
    page: "eu-culture",
    country: "NL",
    name: ["Flower Bicycle", "荷兰花篮单车"],
    target: 1300,
    tilt: -2.0,
    enVerb: "ride a Dutch Flower Bicycle",
    zhVerb: "骑上荷兰郁金香花篮单车",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="23" cy="53" r="11" fill="none" stroke="${INK}" stroke-width="3.2"/>
        <circle cx="57" cy="53" r="11" fill="none" stroke="${INK}" stroke-width="3.2"/>
        <circle cx="23" cy="53" r="4" fill="#ffe066"/>
        <circle cx="57" cy="53" r="4" fill="#ffe066"/>
        <path d="M23 53 35 37h15l7 16m-22-16-4-7h-6m25 7-2-10h6" fill="none" stroke="#62cca8" stroke-width="3.2"/>
        <rect x="52" y="25" width="14" height="11" rx="2.5" fill="#f0c37f"/>
        <circle cx="56" cy="23" r="3.5" fill="#ff84a6"/>
        <circle cx="62" cy="22" r="3.5" fill="#ffe066"/>
        <circle cx="59" cy="19" r="3" fill="#c7a4f7"/>
      </g>
      <circle cx="56.5" cy="30.5" r="1.2" fill="${INK}"/>
      <circle cx="61.5" cy="30.5" r="1.2" fill="${INK}"/>
      <path d="M57.8 32.8q1.2 1.2 2.4 0" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
    `,
  }),
  enStatSticker({
    id: "en-cuckoo",
    page: "eu-culture",
    country: "DE",
    name: ["Cuckoo Clock", "德国布谷鸟钟"],
    target: 60,
    tilt: 2.2,
    statKey: "lagoonSolved",
    icon: "🌙",
    enLabel: "Lagoon",
    zhLabel: "英语泻湖",
    enHint: remaining => `solve ${remaining} more English questions in Moonlight Lagoon for the Cuckoo Clock!`,
    zhHint: remaining => `在「月光泻湖」场景用英语再答对 ${remaining} 题，就能听布谷鸟报时！`,
    unlockedNote: ["Earned with 60 English Lagoon answers!", "英语模式在月光泻湖答对 60 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M31 54v11m18-11v11m-9-11v13" stroke="#b5804c" stroke-width="2"/>
        <circle cx="40" cy="66" r="3.8" fill="#ffe066"/>
        <path d="M29 63l2 5 2-5Zm18 0 2 5 2-5Z" fill="#e69e5c"/>
        <rect x="23" y="29" width="34" height="27" rx="3" fill="#f0be81"/>
        <path d="M17 31 40 13l23 18Z" fill="#77bf78"/>
        <circle cx="40" cy="45" r="7.5" fill="#fffdf6"/>
        <path d="M40 45v-4m0 4 3 2" stroke="${INK}" stroke-width="1.8"/>
        <rect x="35" y="22" width="10" height="9" rx="2" fill="#6b5145"/>
        <circle cx="40" cy="27" r="4.2" fill="#92d8f8"/>
        <path d="m43 26 4 1.5-4 1.5Z" fill="#ffb155"/>
      </g>
      <circle cx="39" cy="26.2" r="1.1" fill="${INK}"/>
      <ellipse cx="38" cy="28.3" rx="1.4" ry=".8" fill="#ff9eb8"/>
    `,
  }),
  enStarSticker({
    id: "en-bull",
    page: "eu-culture",
    country: "ES",
    name: ["Playful Spanish Bull", "西班牙小斗牛"],
    target: 1500,
    tilt: -2.1,
    enVerb: "dance with the Playful Spanish Bull",
    zhVerb: "和可爱的西班牙小斗牛一起跳舞",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M51 39c8-5 16-3 18 5 1 7-4 13-11 13-4 0-7-2-9-5Z" fill="#ff6678"/>
        <path d="M55 42c4-2 8-1 9 3" fill="none" stroke="#ffe066" stroke-width="1.8"/>
        <path d="M24 27c-8-4-11-11-7-14 3-2 7 3 10 8m20 6c8-4 11-11 7-14-3-2-7 3-10 8" fill="#ffe6a3"/>
        <ellipse cx="35" cy="54" rx="15" ry="11" fill="#594d66"/>
        <ellipse cx="26" cy="63" rx="4.5" ry="3" fill="#41384d"/>
        <ellipse cx="44" cy="63" rx="4.5" ry="3" fill="#41384d"/>
        <ellipse cx="35" cy="36" rx="16" ry="13.5" fill="#594d66"/>
        <ellipse cx="35" cy="42.5" rx="10" ry="6.2" fill="#f5c6a8"/>
        <circle cx="35" cy="48" r="2.8" fill="none" stroke="#ffe066" stroke-width="2.2"/>
        <circle cx="46" cy="25" r="3.6" fill="#ff84a3"/>
      </g>
      <circle cx="29.5" cy="34.5" r="2.1" fill="#fff"/>
      <circle cx="40.5" cy="34.5" r="2.1" fill="#fff"/>
      <circle cx="29.9" cy="34.5" r="1.1" fill="${INK}"/>
      <circle cx="40.1" cy="34.5" r="1.1" fill="${INK}"/>
      <circle cx="32" cy="41.5" r="1.2" fill="#8f6350"/>
      <circle cx="38" cy="41.5" r="1.2" fill="#8f6350"/>
      <path d="M32.5 44.5q2.5 2 5 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="25.5" cy="39" rx="2.5" ry="1.4" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="44.5" cy="39" rx="2.5" ry="1.4" fill="#ff9eb8" opacity=".8"/>
    `,
  }),
  enStatSticker({
    id: "en-palette",
    page: "eu-culture",
    country: "FR",
    name: ["Paris Artist Beret", "巴黎画板与贝雷帽"],
    target: 25,
    tilt: 2.0,
    statKey: "roundsCompleted",
    icon: "🎨",
    enLabel: "Rounds",
    zhLabel: "英语冒险",
    enHint: remaining => `finish ${remaining} more English rounds to paint in Paris!`,
    zhHint: remaining => `再完成 ${remaining} 轮英语大冒险，就能拿上巴黎画板与贝雷帽！`,
    unlockedNote: ["Earned by finishing 25 English rounds!", "英语模式完成 25 轮大冒险达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 45c0-14 11-23 25-23 13 0 23 8 23 19 0 7-6 11-11 9-4-1-6 2-5 6 1 5-4 9-11 9-12 0-21-9-21-20Z" fill="#f7e2bc"/>
        <circle cx="28" cy="35" r="4" fill="#ff849e"/>
        <circle cx="39" cy="30" r="4" fill="#ffe066"/>
        <circle cx="51" cy="34" r="4" fill="#8ad8f8"/>
        <circle cx="53" cy="44" r="3.6" fill="#92dec0"/>
        <circle cx="26" cy="48" r="4" fill="#fffdf6"/>
        <path d="M44 62 65 20" stroke="#c98e54" stroke-width="3.6"/>
        <path d="M62 24c4-6 8-7 9-3-1 4-5 7-9 3Z" fill="#c5a4f7"/>
      </g>
      <circle cx="35.5" cy="45.5" r="1.7" fill="${INK}"/>
      <circle cx="43.5" cy="45.5" r="1.7" fill="${INK}"/>
      <path d="M37.5 48.8q2 2 4 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="32.5" cy="48" rx="2" ry="1.1" fill="#ff9eb8" opacity=".8"/>
      <ellipse cx="46.5" cy="48" rx="2" ry="1.1" fill="#ff9eb8" opacity=".8"/>
    `,
  }),
  enStarSticker({
    id: "en-midsummer",
    page: "eu-culture",
    country: "SE",
    name: ["Midsummer Crown", "瑞典仲夏节花环"],
    target: 1750,
    tilt: -1.8,
    enVerb: "weave a Swedish Midsummer Crown",
    zhVerb: "编织瑞典仲夏节花环",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M34 56 26 68m20-12 8 12" stroke="#68b6f0" stroke-width="4.5"/>
        <path d="M38 57 34 68m8-11 4 11" stroke="#ffe066" stroke-width="4"/>
        <circle cx="40" cy="37" r="20" fill="none" stroke="#76cc82" stroke-width="9"/>
        <circle cx="40" cy="37" r="20" fill="none" stroke="${INK}" stroke-width="2.1"/>
        <circle cx="40" cy="17" r="6" fill="#ffe066"/>
        <circle cx="23" cy="28" r="5.5" fill="#92d8f8"/>
        <circle cx="57" cy="28" r="5.5" fill="#ff9ec0"/>
        <circle cx="24" cy="48" r="5.5" fill="#fffdf6"/>
        <circle cx="56" cy="48" r="5.5" fill="#ffe066"/>
        <circle cx="40" cy="56" r="5.5" fill="#92d8f8"/>
      </g>
      <circle cx="38" cy="16.5" r="1.2" fill="${INK}"/>
      <circle cx="42" cy="16.5" r="1.2" fill="${INK}"/>
      <path d="M38.8 18.8q1.2 1.2 2.4 0" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
      <path d="m40 31 1.4 3.5 3.5 1.4-3.5 1.4-1.4 3.5-1.4-3.5-3.5-1.4 3.5-1.4Z" fill="#ffe066"/>
    `,
  }),
  enStatSticker({
    id: "en-nutcracker",
    page: "eu-culture",
    country: "DE",
    name: ["Nutcracker Soldier", "德国胡桃夹子"],
    target: 400,
    tilt: 2.1,
    statKey: "totalSolved",
    icon: "💂",
    enLabel: "Solved",
    zhLabel: "英语答对",
    enHint: remaining => `solve ${remaining} more English equations to march with the Nutcracker!`,
    zhHint: remaining => `英语模式累计再答对 ${remaining} 道题，就能遇见德国胡桃夹子小兵！`,
    unlockedNote: ["Earned by solving 400 English equations!", "英语模式累计答对 400 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="27" y="12" width="26" height="14" rx="4" fill="#525d85"/>
        <rect x="24" y="23" width="32" height="4" rx="2" fill="#ffe066"/>
        <circle cx="40" cy="18" r="2.8" fill="#ffe066"/>
        <rect x="27" y="27" width="26" height="18" rx="6" fill="#ffdec2"/>
        <path d="M27 45h26l2 16H25Z" fill="#f06c7a"/>
        <path d="M31 50h18m-18 5h18" stroke="#ffe066" stroke-width="2.4"/>
        <rect x="28" y="61" width="9" height="6" rx="2" fill="#463e52"/>
        <rect x="43" y="61" width="9" height="6" rx="2" fill="#463e52"/>
        <path d="M31 40c2-2 6-1 9 1 3-2 7-3 9-1" fill="none" stroke="#fffdf8" stroke-width="3"/>
      </g>
      <circle cx="34.5" cy="34.5" r="2" fill="${INK}"/>
      <circle cx="45.5" cy="34.5" r="2" fill="${INK}"/>
      <circle cx="35.1" cy="33.9" r=".7" fill="#fff"/>
      <circle cx="46.1" cy="33.9" r=".7" fill="#fff"/>
      <ellipse cx="30.5" cy="38" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="49.5" cy="38" rx="2.3" ry="1.3" fill="#ff9eb8" opacity=".85"/>
    `,
  }),

  // ── Page 4: Myths & Legends ──────────────────────────────────────────
  enStarSticker({
    id: "en-tomte",
    page: "eu-myths",
    country: "SE",
    name: ["Tomte Gnome", "瑞典汤姆特精灵"],
    target: 2000,
    tilt: -2.2,
    enVerb: "befriend Sweden's forest Tomte Gnome",
    zhVerb: "结识瑞典北欧森林汤姆特小精灵",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="33" cy="64" rx="5.5" ry="3.4" fill="#6b5145"/>
        <ellipse cx="47" cy="64" rx="5.5" ry="3.4" fill="#6b5145"/>
        <path d="M24 44h32l3 18H21Z" fill="#77a7d9"/>
        <path d="M24 41c-2 10 6 19 16 19s18-9 16-19Z" fill="#fffdf8"/>
        <path d="M19 39c6-16 14-27 23-27 6 0 11 4 13 9-4 0-5 2-4 5 4 4 8 8 10 13-13 4-29 4-42 0Z" fill="#f06b7a"/>
        <ellipse cx="40" cy="40" rx="5.5" ry="4.5" fill="#ffcaa6"/>
        <circle cx="57" cy="21" r="3" fill="#fffdf8"/>
      </g>
      <ellipse cx="32" cy="43" rx="2.5" ry="1.4" fill="#ff9eb8" opacity=".85"/>
      <ellipse cx="48" cy="43" rx="2.5" ry="1.4" fill="#ff9eb8" opacity=".85"/>
      <path d="m18 19 1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#ffe066"/>
    `,
  }),
  enStatSticker({
    id: "en-dutchman",
    page: "eu-myths",
    country: "NL",
    name: ["Flying Dutchman", "飞翔的荷兰人"],
    target: 120,
    tilt: 2.0,
    statKey: "subSolved",
    icon: "⛵",
    enLabel: "Minus",
    zhLabel: "英语减法",
    enHint: remaining => `solve ${remaining} more English subtractions to spot the Flying Dutchman ship!`,
    zhHint: remaining => `再答对 ${remaining} 道英语减法题，就能遇见传奇发光帆船「飞翔的荷兰人」！`,
    unlockedNote: ["Earned with 120 English subtractions!", "英语模式答对 120 道减法题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 16v30" stroke="#7c87b5" stroke-width="2.8"/>
        <path d="M40 17c14 3 19 11 17 22-8-3-13-3-17 0Z" fill="#b7f5e8"/>
        <path d="M40 21c-12 3-16 10-14 19 6-2 10-2 14 0Z" fill="#a0e8fa"/>
        <path d="M40 16l9-3-9-3Z" fill="#ffe066"/>
        <path d="M16 45h48c-3 10-11 14-24 14S19 55 16 45Z" fill="#8292c7"/>
        <path d="M13 61q9-4 18 0t18 0 18 0" fill="none" stroke="#8de8f5" stroke-width="3"/>
      </g>
      <circle cx="35.5" cy="51.5" r="1.6" fill="#fffdf6"/>
      <circle cx="44.5" cy="51.5" r="1.6" fill="#fffdf6"/>
      <path d="M38 54.2q2 1.8 4 0" fill="none" stroke="#fffdf6" stroke-width="1.5" stroke-linecap="round"/>
      <path d="m18 22 1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1Z" fill="#b7f5e8"/>
      <path d="m63 23 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffe066"/>
    `,
  }),
  enStarSticker({
    id: "en-gargoyle",
    page: "eu-myths",
    country: "FR",
    name: ["Little Gargoyle", "巴黎小石像鬼"],
    target: 2300,
    tilt: -2.1,
    enVerb: "meet Paris's Little Gargoyle",
    zhVerb: "唤醒巴黎圣母院萌萌小石像鬼",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M25 43c-11-9-16-4-13 5 3 6 9 7 14 4Zm30 0c11-9 16-4 13 5-3 6-9 7-14 4Z" fill="#9ea6c4"/>
        <rect x="18" y="59" width="44" height="7" rx="3" fill="#cfc9db"/>
        <ellipse cx="40" cy="51" rx="14" ry="11" fill="#b8b4cc"/>
        <path d="m28 24-4-10 10 6Zm24 0 4-10-10 6Z" fill="#9ea6c4"/>
        <ellipse cx="40" cy="34" rx="15" ry="12.5" fill="#c7c3d9"/>
        <ellipse cx="32" cy="59" rx="4.5" ry="3" fill="#a8a3bd"/>
        <ellipse cx="48" cy="59" rx="4.5" ry="3" fill="#a8a3bd"/>
      </g>
      <circle cx="34" cy="33.5" r="2.2" fill="${INK}"/>
      <circle cx="46" cy="33.5" r="2.2" fill="${INK}"/>
      <circle cx="34.7" cy="32.8" r=".8" fill="#fff"/>
      <circle cx="46.7" cy="32.8" r=".8" fill="#fff"/>
      <path d="M36.5 38q3.5 3 7 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="m37.5 38.5 1 2 1-1.5m2 0 1 1.5 1-2" fill="#fff" stroke="none"/>
      <ellipse cx="29.5" cy="37" rx="2.5" ry="1.4" fill="#ffa3bf" opacity=".85"/>
      <ellipse cx="50.5" cy="37" rx="2.5" ry="1.4" fill="#ffa3bf" opacity=".85"/>
    `,
  }),
  enStatSticker({
    id: "en-lorelei",
    page: "eu-myths",
    country: "DE",
    name: ["Lorelei of the Rhine", "莱茵河罗蕾莱"],
    target: 140,
    tilt: 2.2,
    statKey: "lagoonSolved",
    icon: "🎶",
    enLabel: "Lagoon",
    zhLabel: "英语泻湖",
    enHint: remaining => `solve ${remaining} more English questions in Moonlight Lagoon to hear Lorelei sing!`,
    zhHint: remaining => `在「月光泻湖」场景用英语再答对 ${remaining} 题，就能听到莱茵河罗蕾莱的歌声！`,
    unlockedNote: ["Earned with 140 English Lagoon answers!", "英语模式月光泻湖答对 140 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 66q6-4 13-1t15 0 17 0 15-1" fill="none" stroke="#83c6db" stroke-width="2.4"/>
        <path d="m12 64 9-10 8-3 5-6 21-1 3 7-5 5-3 10Z" fill="#a4abc0"/>
        <path d="m22 59 13-4 5-7m-3 17 9-9" fill="none" stroke="#6f7893" stroke-width="1.3"/>
        <path d="M31 35c-2-11 2-22 12-22 10-1 14 8 15 16 1 6 4 10 7 14-8 4-16 2-21-2-4 2-10 2-13-6Z" fill="#f6cf78"/>
        <path d="M34 42c4-6 8-6 12-5 3 2 5 6 5 10 6 1 9 5 10 10-3 3-11 0-16-2-7 2-14-1-15-5Z" fill="#a393d1"/>
        <path d="M38 50q3-3 8-2l7 5" fill="none" stroke="#7b6d98" stroke-width="1.15"/>
        <path d="M32 26c6 0 10-5 11-7 2 5 5 6 9 7l-1 6c-1 5-5 7-9 7-6 0-10-5-10-13Z" fill="#f6d7c0"/>
        <path d="M46 43q6 1 10-6" fill="none" stroke="#f6d7c0" stroke-width="2.5"/>
        <path d="m55 35 3-5 2 1-3 5m0-2 2 1" fill="#e7a858" stroke-width="1.15"/>
        <path d="M18 37v-9l6-2v8" fill="none" stroke="#917fc3" stroke-width="1.35"/>
        <ellipse cx="16.5" cy="37" rx="2" ry="1.4" fill="#917fc3" stroke="none"/>
        <ellipse cx="22.5" cy="34" rx="2" ry="1.4" fill="#917fc3" stroke="none"/>
      </g>
      <path d="M36 29q1.3-1.5 2.6 0m5.8 0q1.3-1.5 2.6 0" fill="none" stroke="${INK}" stroke-width="1.15" stroke-linecap="round"/>
      <ellipse cx="41.5" cy="33.5" rx="1.15" ry="1.35" fill="${INK}"/>
    `,
  }),
  enStarSticker({
    id: "en-perez",
    page: "eu-myths",
    country: "ES",
    name: ["Ratoncito Pérez", "西班牙牙仙小老鼠"],
    target: 2600,
    tilt: -1.9,
    enVerb: "welcome Spain's Tooth Mouse Pérez",
    zhVerb: "迎接西班牙牙仙小老鼠佩雷斯",
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="24" cy="24" r="9.5" fill="#d9d2e3"/>
        <circle cx="24" cy="24" r="5.5" fill="#ffb8cb" stroke="none"/>
        <circle cx="56" cy="24" r="9.5" fill="#d9d2e3"/>
        <circle cx="56" cy="24" r="5.5" fill="#ffb8cb" stroke="none"/>
        <ellipse cx="40" cy="54" rx="14" ry="11" fill="#d9d2e3"/>
        <ellipse cx="40" cy="37" rx="15" ry="13" fill="#e6e0f0"/>
        <path d="M29 50c2-5 9-5 11-1 2-4 9-4 11 1v9c-4 3-7 2-11-1-4 3-7 4-11 1Z" fill="#fffdf8"/>
        <circle cx="56" cy="55" r="5.5" fill="#ffe066"/>
      </g>
      <circle cx="34" cy="36" r="2.1" fill="${INK}"/>
      <circle cx="46" cy="36" r="2.1" fill="${INK}"/>
      <circle cx="34.7" cy="35.3" r=".7" fill="#fff"/>
      <circle cx="46.7" cy="35.3" r=".7" fill="#fff"/>
      <ellipse cx="40" cy="39.5" rx="2.3" ry="1.6" fill="#ff8ca8"/>
      <path d="M37 42.5q3 2.2 6 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="30" cy="40" rx="2.4" ry="1.4" fill="#ffa0bc" opacity=".8"/>
      <ellipse cx="50" cy="40" rx="2.4" ry="1.4" fill="#ffa0bc" opacity=".8"/>
      <path d="m18 49 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffe066"/>
    `,
  }),
  enStatSticker({
    id: "en-frogprince",
    page: "eu-myths",
    country: "DE",
    name: ["Frog Prince", "德国格林青蛙王子"],
    target: 25,
    tilt: 1.8,
    statKey: "bestStreak",
    icon: "👑",
    enLabel: "Streak",
    zhLabel: "英语连对",
    enHint: () => "get a 25-answer streak in English to crown the Frog Prince!",
    zhHint: () => "英语模式一口气连续答对 25 题，就能解锁德国格林青蛙王子！",
    unlockedNote: ["Earned with a 25-answer English streak!", "英语模式连续答对 25 题达成！"],
    art: `
      <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M33 21 31 12l5 4 4-6 4 6 5-4-2 9Z" fill="#ffe066"/>
        <circle cx="29" cy="29" r="7.5" fill="#92de8b"/>
        <circle cx="51" cy="29" r="7.5" fill="#92de8b"/>
        <ellipse cx="40" cy="46" rx="22" ry="16" fill="#92de8b"/>
        <ellipse cx="40" cy="53" rx="14" ry="8" fill="#e9fad9" stroke="none"/>
        <circle cx="60" cy="56" r="6.5" fill="#ffe066"/>
        <path d="M58 53q2-1.5 4 0" fill="none" stroke="#fff" stroke-width="1.8"/>
      </g>
      <circle cx="29" cy="29" r="4.2" fill="#fff"/>
      <circle cx="51" cy="29" r="4.2" fill="#fff"/>
      <circle cx="29.5" cy="29" r="2.2" fill="${INK}"/>
      <circle cx="50.5" cy="29" r="2.2" fill="${INK}"/>
      <circle cx="30.2" cy="28.2" r=".8" fill="#fff"/>
      <circle cx="51.2" cy="28.2" r=".8" fill="#fff"/>
      <path d="M33 43q7 5 14 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="26" cy="42" rx="3.2" ry="1.8" fill="#ffa0bc" opacity=".85"/>
      <ellipse cx="54" cy="42" rx="3.2" ry="1.8" fill="#ffa0bc" opacity=".85"/>
    `,
  }),
];
