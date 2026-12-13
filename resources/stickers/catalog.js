// Sticker Book catalog, pure vector artwork, and hybrid achievement rules.

export const STICKER_PAGES = [
  {
    id: "sky",
    number: 1,
    title: ["Dreamy Sky", "梦幻天空"],
    subtitle: ["Rainbows, wings & stardust", "彩虹、小翅膀与星光"],
    accent: "#f48fb1",
    tabBg: "#ffe7ef",
  },
  {
    id: "sweet",
    number: 2,
    title: ["Sweet Tales", "甜美童话"],
    subtitle: ["Fluffy friends & yummy treats", "软萌伙伴与甜甜点心"],
    accent: "#9f84e8",
    tabBg: "#efe9ff",
  },
];

const INK = "#3c354a";

export const STICKERS = [
  // ── Page 1: Dreamy Sky ───────────────────────────────────────────────
  {
    id: "rainbow",
    page: "sky",
    name: ["Rainbow", "彩虹"],
    kind: "stars",
    target: 10,
    tilt: -2.4,
    value: rewards => rewards.stars,
    progressText: (current, target, lang) => lang === "zh" ? `⭐ ${current}/${target}` : `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，就能点亮彩虹贴纸啦！`
      : `Collect ${remaining} more stars to earn the Rainbow sticker!`,
    unlockedNote: ["Earned with 10 lifetime stars!", "累计收集 10 颗星星达成！"],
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
    page: "sky",
    name: ["Little Bird", "歌唱小鸟"],
    kind: "stars",
    target: 20,
    tilt: 2.2,
    value: rewards => rewards.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，就能迎来歌唱小鸟啦！`
      : `Collect ${remaining} more stars to welcome the Little Bird!`,
    unlockedNote: ["Earned with 20 lifetime stars!", "累计收集 20 颗星星达成！"],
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
    page: "sky",
    name: ["Butterfly", "花园蝴蝶"],
    kind: "stars",
    target: 35,
    tilt: -1.8,
    value: rewards => rewards.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，花园蝴蝶就会飞来哦！`
      : `Collect ${remaining} more stars to invite the Butterfly!`,
    unlockedNote: ["Earned with 35 lifetime stars!", "累计收集 35 颗星星达成！"],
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
  {
    id: "wand",
    page: "sky",
    name: ["Magic Wand", "魔法星棒"],
    kind: "special",
    target: 3,
    tilt: 2.6,
    value: rewards => rewards.stats.bestStreak,
    progressText: (current, target, lang) => lang === "zh" ? `🌈 连对 ${current}/${target}` : `🌈 Streak ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `一口气连续答对 3 题，就能解锁魔法星棒！`
      : `Get 3 answers right in a row to unlock the Magic Wand!`,
    unlockedNote: ["Earned with a 3-answer streak!", "连续答对 3 题达成！"],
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
  },
  {
    id: "moon",
    page: "sky",
    name: ["Sleepy Moon", "晚安月亮"],
    kind: "special",
    target: 3,
    tilt: -2.1,
    value: rewards => rewards.stats.lagoonSolved,
    progressText: (current, target, lang) => lang === "zh" ? `🌙 泻湖 ${current}/${target}` : `🌙 Lagoon ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `去「月光泻湖」场景再答对 ${remaining} 题，就能收集晚安月亮！`
      : `Solve ${remaining} more in Moonlight Lagoon to earn Sleepy Moon!`,
    unlockedNote: ["Earned in Moonlight Lagoon!", "在月光泻湖答对 3 题达成！"],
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
  },
  {
    id: "unicorn",
    page: "sky",
    name: ["Unicorn", "梦幻独角兽"],
    kind: "special",
    target: 5,
    tilt: 1.9,
    value: rewards => rewards.stats.bestStreak,
    progressText: (current, target, lang) => lang === "zh" ? `✨ 连对 ${current}/${target}` : `✨ Streak ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `一口气连续答对 5 题，就能召唤梦幻独角兽！`
      : `Get 5 answers right in a row to summon the Unicorn!`,
    unlockedNote: ["Earned with a 5-answer streak!", "连续答对 5 题达成！"],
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
  },

  // ── Page 2: Sweet Tales ──────────────────────────────────────────────
  {
    id: "flower",
    page: "sweet",
    name: ["Happy Daisy", "微笑小花"],
    kind: "special",
    target: 1,
    tilt: -2.2,
    value: rewards => rewards.stats.roundsCompleted,
    progressText: (current, target, lang) => lang === "zh" ? `🌼 冒险 ${current}/${target}` : `🌼 Round ${current}/${target}`,
    hint: (_remaining, lang) => lang === "zh"
      ? `完整玩完 1 轮大冒险，就能收获微笑小花！`
      : `Finish 1 full round to bloom the Happy Daisy!`,
    unlockedNote: ["Earned by finishing a round!", "完成 1 轮大冒险达成！"],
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
  },
  {
    id: "cat",
    page: "sweet",
    name: ["Sweet Kitten", "小猫咪"],
    kind: "stars",
    target: 50,
    tilt: 2.3,
    value: rewards => rewards.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，就能抱走软萌小猫咪！`
      : `Collect ${remaining} more stars to adopt the Sweet Kitten!`,
    unlockedNote: ["Earned with 50 lifetime stars!", "累计收集 50 颗星星达成！"],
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
  },
  {
    id: "bunny",
    page: "sweet",
    name: ["Fluffy Bunny", "小白兔"],
    kind: "stars",
    target: 70,
    tilt: -1.7,
    value: rewards => rewards.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，就能遇见垂耳小白兔！`
      : `Collect ${remaining} more stars to meet the Fluffy Bunny!`,
    unlockedNote: ["Earned with 70 lifetime stars!", "累计收集 70 颗星星达成！"],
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
  },
  {
    id: "ice-cream",
    page: "sweet",
    name: ["Ice Cream", "草莓冰淇淋"],
    kind: "stars",
    target: 95,
    tilt: 2.1,
    value: rewards => rewards.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，就能解锁草莓冰淇淋！`
      : `Collect ${remaining} more stars to enjoy the Ice Cream!`,
    unlockedNote: ["Earned with 95 lifetime stars!", "累计收集 95 颗星星达成！"],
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
  },
  {
    id: "cupcake",
    page: "sweet",
    name: ["Cupcake", "纸杯蛋糕"],
    kind: "stars",
    target: 120,
    tilt: -2.3,
    value: rewards => rewards.stars,
    progressText: (current, target) => `⭐ ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `再收集 ${remaining} 颗星星，就能解锁甜甜纸杯蛋糕！`
      : `Collect ${remaining} more stars to bake the Cupcake!`,
    unlockedNote: ["Earned with 120 lifetime stars!", "累计收集 120 颗星星达成！"],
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
  },
  {
    id: "crown",
    page: "sweet",
    name: ["Princess Crown", "闪亮皇冠"],
    kind: "special",
    target: 30,
    tilt: 1.8,
    value: rewards => rewards.stats.totalSolved,
    progressText: (current, target, lang) => lang === "zh" ? `👑 答对 ${current}/${target}` : `👑 Solved ${current}/${target}`,
    hint: (remaining, lang) => lang === "zh"
      ? `累计再答对 ${remaining} 道题，就能戴上闪亮皇冠！`
      : `Solve ${remaining} more equations to earn the Princess Crown!`,
    unlockedNote: ["Earned by solving 30 equations!", "累计答对 30 道题达成！"],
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
  },
];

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

export const STICKER_BY_ID = new Map(STICKERS.map(item => [item.id, item]));

export function stickerProgress(item, rewards) {
  const raw = Math.max(0, Number(item.value(rewards)) || 0);
  const current = Math.min(raw, item.target);
  const remaining = Math.max(0, item.target - raw);
  return {current, target: item.target, remaining, met: raw >= item.target};
}

export function stickerState(item, rewards) {
  if (rewards.placed.includes(item.id)) return "placed";
  if (rewards.unlocked.includes(item.id)) return "ready";
  return "locked";
}

export function unplacedStickerIds(rewards) {
  return rewards.unlocked.filter(id => STICKER_BY_ID.has(id) && !rewards.placed.includes(id));
}

export function evaluateStickers(rewards) {
  const newlyEarned = [];
  for (const item of STICKERS) {
    if (rewards.unlocked.includes(item.id)) continue;
    if (stickerProgress(item, rewards).met) {
      rewards.unlocked.push(item.id);
      newlyEarned.push(item.id);
    }
  }
  return newlyEarned;
}

export function normalizeRewards(saved) {
  const stars = Number.isSafeInteger(saved?.stars) && saved.stars >= 0 ? saved.stars : 0;
  const rawUnlocked = Array.isArray(saved?.unlocked) ? saved.unlocked : [];
  const legacyIds = ["dinosaur", "rocket"];
  const legacyUnlocked = [
    ...new Set([
      ...(Array.isArray(saved?.legacyUnlocked) ? saved.legacyUnlocked : []),
      ...rawUnlocked.filter(id => legacyIds.includes(id)),
    ]),
  ];
  const validUnlocked = STICKERS.map(item => item.id).filter(id => rawUnlocked.includes(id));
  // Legacy saves didn't have `placed`: treat previously earned stickers as already placed.
  const rawPlaced = Array.isArray(saved?.placed) ? saved.placed : validUnlocked;
  const placed = validUnlocked.filter(id => rawPlaced.includes(id));
  const rawStats = saved?.stats && typeof saved.stats === "object" ? saved.stats : {};
  const stats = {
    totalSolved: Number.isSafeInteger(rawStats.totalSolved) && rawStats.totalSolved >= 0 ? rawStats.totalSolved : 0,
    bestStreak: Number.isSafeInteger(rawStats.bestStreak) && rawStats.bestStreak >= 0 ? rawStats.bestStreak : 0,
    roundsCompleted: Number.isSafeInteger(rawStats.roundsCompleted) && rawStats.roundsCompleted >= 0 ? rawStats.roundsCompleted : 0,
    lagoonSolved: Number.isSafeInteger(rawStats.lagoonSolved) && rawStats.lagoonSolved >= 0 ? rawStats.lagoonSolved : 0,
    quickSolved: Number.isSafeInteger(rawStats.quickSolved) && rawStats.quickSolved >= 0 ? rawStats.quickSolved : 0,
    lightningSolved: Number.isSafeInteger(rawStats.lightningSolved) && rawStats.lightningSolved >= 0 ? rawStats.lightningSolved : 0,
  };
  const rewards = {version: 2, stars, unlocked: validUnlocked, placed, legacyUnlocked, stats};
  evaluateStickers(rewards);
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
