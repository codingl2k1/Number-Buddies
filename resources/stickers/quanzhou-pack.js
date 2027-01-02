// Quanzhou Sticker Book pack: two pages of original vector stickers.

const INK = "#3c354a";

export const QUANZHOU_PAGES = [
  {
    id: "quanzhou-heritage",
    album: "quanzhou",
    number: 1,
    title: ["Maritime Heritage", "海丝古迹"],
    subtitle: ["Stone pagodas, temples & bridges", "石塔、庙宇与古桥"],
    accent: "#d78161",
    tabBg: "#ffeadd",
  },
  {
    id: "quanzhou-streets",
    album: "quanzhou",
    number: 2,
    title: ["Old Town Streets", "街巷风物"],
    subtitle: ["Flower wreaths, snacks & puppetry", "簪花、小吃与提线木偶"],
    accent: "#50aca0",
    tabBg: "#e1f5ef",
  },
];

function correctAnswers(count, more, enType = "", zhType = "") {
  const question = count === 1 ? "question" : "questions";
  return [
    `Get ${count}${more ? " more" : ""} ${enType ? `${enType} ` : ""}${question} right`,
    `${more ? "再" : ""}答对 ${count} 道${zhType}题`,
  ];
}

const GOALS = {
  stars: {
    value: track => track.stars,
    text: (count, more) => [
      `Get ${count}${more ? " more" : ""} ${count === 1 ? "star" : "stars"}`,
      `${more ? "再" : ""}拿到 ${count} 颗星星`,
    ],
  },
  totalSolved: {
    value: track => track.stats.totalSolved,
    text: correctAnswers,
  },
  addSolved: {
    value: track => track.stats.totalSolved - track.stats.subSolved,
    text: (count, more) => correctAnswers(count, more, "addition", "加法"),
  },
  subSolved: {
    value: track => track.stats.subSolved,
    text: (count, more) => correctAnswers(count, more, "subtraction", "减法"),
  },
  overTenAddSolved: {
    value: track => track.stats.overTenAddSolved,
    text: (count, more) => [
      `Solve ${count}${more ? " more" : ""} addition ${count === 1 ? "problem" : "problems"} with an answer over 10`,
      `${more ? "再" : ""}答对 ${count} 道加起来超过 10 的题`,
    ],
    tip: [
      "Try addition in Explorer. A problem like 8 + 5 counts.",
      "选探索者难度玩加法或混合，比如答对 8 + 5 就算一道。",
    ],
  },
  teenSubSolved: {
    value: track => track.stats.teenSubSolved,
    text: (count, more) => [
      `Solve ${count}${more ? " more" : ""} subtraction ${count === 1 ? "problem" : "problems"} starting with a teen number`,
      `${more ? "再" : ""}答对 ${count} 道从十几开始减的题`,
    ],
    tip: [
      "Try subtraction in Explorer. A problem like 14 − 6 counts.",
      "选探索者难度玩减法或混合，比如答对 14 − 6 就算一道。",
    ],
  },
  crossTenSubSolved: {
    value: track => track.stats.crossTenSubSolved,
    text: (count, more) => [
      `Subtract from a teen number to a single digit ${count}${more ? " more" : ""} ${count === 1 ? "time" : "times"}`,
      `${more ? "再" : ""}答对 ${count} 道从十几减到个位数的题`,
    ],
    tip: [
      "Choose subtraction or mixed practice in Explorer. A problem like 14 − 6 counts.",
      "选探索者难度玩减法或混合，比如答对 14 − 6 就算一道。",
    ],
  },
  quickSolved: {
    value: track => track.stats.quickSolved,
    text: (count, more) => [
      `Get ${count}${more ? " more" : ""} quick voice ${count === 1 ? "bonus" : "bonuses"}`,
      `${more ? "再" : ""}拿到 ${count} 次语音快答奖励`,
    ],
    tip: [
      "Say the right answer quickly. SUPER! and YEAH! both count.",
      "用语音快速答对，看到「超快」或「闪电秒答」都算一次。",
    ],
  },
  lightningSolved: {
    value: track => track.stats.lightningSolved,
    text: (count, more) => [
      `Get ${count}${more ? " more" : ""} lightning voice ${count === 1 ? "bonus" : "bonuses"}`,
      `${more ? "再" : ""}拿到 ${count} 次闪电秒答奖励`,
    ],
    tip: [
      "Say the right answer extra quickly. Look for the golden YEAH!",
      "用语音飞快答对，看到金色的「闪电秒答」就算一次。",
    ],
  },
};

function quanzhouSticker({id, page, name, target, tilt, metric, prerequisites, art}) {
  const goal = GOALS[metric];
  const goalText = goal.text(target);
  return {
    id: `quanzhou-${id}`,
    album: "quanzhou",
    page: `quanzhou-${page}`,
    name,
    kind: metric === "stars" ? "stars" : "special",
    target,
    prerequisites,
    tilt,
    value: goal.value,
    goalText,
    hint: (remaining, lang) => {
      const showRemaining = remaining > 0 && remaining < target;
      const [en, zh] = showRemaining ? goal.text(remaining, true) : goalText;
      const condition = lang === "zh"
        ? `在「泉州」${zh}，就能拿到这张贴纸！`
        : `${en} in Quanzhou to get this sticker!`;
      return goal.tip ? `${condition} ${goal.tip[lang === "zh" ? 1 : 0]}` : condition;
    },
    unlockedNote: ["You earned this in Quanzhou!", "你在泉州拿到了这张贴纸！"],
    art,
  };
}

const STONE_PAGODA = `
  <path d="M-10-4v-8l2-3 4-39h8l4 39 2 3v8Z" fill="#dfceb9"/>
  <path d="M2-53h2l4 38 2 3v8H4L3-15Z" fill="#afa4a3" stroke="none"/>
  <path d="M-2-52v-2q2-2 2-6 0 4 2 6v2Z" fill="#d1b496" stroke-width="1.3"/>
  <g fill="#b9afaa" stroke-width="1.35">
    <path d="M-7-49q4-2 5-5h4q1 3 5 5-6 4-14 0Z"/>
    <path d="M-8-40q4.5-2 6-5h4q1.5 3 6 5-8 4-16 0Z"/>
    <path d="M-9-31q5-2 6.5-5h5q1.5 3 6.5 5-9 4-18 0Z"/>
    <path d="M-10.5-21q5.5-2 7.5-5h6q2 3 7.5 5-10 4.5-21 0Z"/>
    <path d="M-12-11q6-2 8.5-5h7q2.5 3 8.5 5-11 5-24 0Z"/>
  </g>
  <path d="M0-46v1.3m0 7.6v1.3m0 7.8v1.8m0 7.6v2.1m0 8v2.9" fill="none" stroke="#675867" stroke-width="2"/>
  <path d="M-11-4h22l2 4H-13Z" fill="#c6b4a7"/>
`;

const BOAT_PIER = `
  <path d="M-4 0h8v11l2 5-6 5-7-4 2-5Z" fill="#c4b6a8"/>
  <path d="M0 1h4v10l2 5-6 5 1-6Z" fill="#998b8d" stroke="none"/>
  <path d="m-5 12 6 3 3-4m-4 9 1-5" fill="none" stroke="#877b80" stroke-width="1"/>
`;

const WREATH_FLOWER = `
  <path d="M0-3.5c-3.4-4.2-7.2-.7-4.1 2.2-5 1.3-3.4 6 1 4.5-.5 4.7 5.1 5.2 5.4.3 4.8 1.4 6.5-3.4 1.4-4.7C6-4.9 2.3-7.4 0-3.5Z"/>
  <circle cy=".5" r="1.9" fill="#ffd675" stroke="none"/>
`;

export const QUANZHOU_STICKERS = [
  quanzhouSticker({
    id: "kaiyuan",
    page: "heritage",
    name: ["Kaiyuan Twin Pagodas", "开元寺东西塔"],
    target: 80,
    tilt: -2.4,
    metric: "stars",
    art: `
      <g stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 62q5-6 14-5l9 3q8-4 17 0l8-3q11-2 16 5 3 5-5 7-27 5-55 0-7-2-4-7Z" fill="#9bc69c"/>
        <path d="M32 23q-2-2 0-4 2-2 5-1 3-5 7-1 4-1 6 2 2 4-3 5H34Z" fill="#fff4de" stroke="#9c7880" stroke-width="1.2"/>
        <g transform="translate(20 64) scale(.91)">${STONE_PAGODA}</g>
        <g transform="translate(60 65)">${STONE_PAGODA}</g>
        <path d="M27 55h26v12H27Z" fill="#f3d1a9"/>
        <path d="M24 55q6-2 10-9h12q4 7 10 9-15 2-32 0Z" fill="#ce6d60"/>
        <path d="M31 54q4-2 6-7m12 7q-4-2-6-7" fill="none" stroke="#f4a384" stroke-width="1.4"/>
        <path d="M31 57v9m18-9v9" stroke="#a35456" stroke-width="2.3"/>
        <path d="M37 67v-6q3-4 6 0v6" fill="#706070"/>
        <path d="M25 67h30l3 3H22Z" fill="#e6d5be"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "qingjing-mosque",
    page: "heritage",
    name: ["Qingjing Mosque", "清净寺"],
    target: 40,
    tilt: 1.7,
    metric: "quickSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M55 23l12 6v27l5 1v10l-14 3-9-6Z" fill="#8eaaa3"/>
        <path d="M13 67V29l6-3V15h6v4h5v-4h6v4h5v-4h6v4h5v-4h6v11l6 2v39Z" fill="#c5cec0"/>
        <path d="M14 31h49m-45-5h41m-45 19h9m30 0h9m-48 11h7m33 0h9m0-17 4 2m-4 12 4 2" fill="none" stroke="#879b92" stroke-width="1.25"/>
        <path d="M20 67V49q0-12 18-25 18 13 18 25v18Z" fill="#e4ceb0"/>
        <path d="M25 67V49q0-10 13-20 13 10 13 20v18Z" fill="#9faa98" stroke-width="1.5"/>
        <path d="M30 67V49q0-8 8-15 8 7 8 15v18Z" fill="#62636c" stroke-width="1.5"/>
        <path d="M36 65V51q0-6 5-11 5 6 5 10v15Z" fill="#ddba96" stroke="none"/>
        <path d="M21 50h9m16 0h10m-34-9 7 3m24-3-7 3" fill="none" stroke="#8b776f" stroke-width="1.1"/>
        <path d="M10 67h54l-3 4H12Z" fill="#dfd6c2"/>
        <path d="M10 67q-5-2-3-7 4 0 5 4 1-6 4-5 2 4-1 8Z" fill="#99c293" stroke-width="1.4"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "luoyang-bridge",
    page: "heritage",
    name: ["Luoyang Bridge", "洛阳桥"],
    target: 40,
    tilt: -1.6,
    metric: "subSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 58q5-4 13-4 6-4 15-3 13-5 22-3 9-2 15 3 6 6-4 10-8 3-17 3-12 5-23 5-15 4-21-3-4-3 0-8Z" fill="#93d7db" stroke="#538a9a"/>
        <path d="M9 65q4 2 9 1m16-1q5 1 9-1m14-4q5 1 11-2" fill="none" stroke="#e8fbf7" stroke-width="1.5"/>
        <g transform="translate(64 37) scale(.73)">${BOAT_PIER}</g>
        <g transform="translate(51 40) scale(.82)">${BOAT_PIER}</g>
        <g transform="translate(35 44) scale(.91)">${BOAT_PIER}</g>
        <g transform="translate(18 49)">${BOAT_PIER}</g>
        <path d="M7 48 67 30l8 4L14 54Z" fill="#ecdfca"/>
        <path d="M14 54 75 34v5L14 60 7 53v-5Z" fill="#cdbeb0"/>
        <path d="m23 51 0 5m12-9v5m12-9v5m12-9v5m8-8v5" fill="none" stroke="#8f8081" stroke-width="1.1"/>
        <path d="M13 48v-7l60-18v7m-50 15v-7m11 4v-7m11 4v-7m11 4v-7m9 4v-7" fill="none" stroke="#695f66" stroke-width="2"/>
        <path d="m12 41 61-18" stroke="#e7d8bf" stroke-width="1.15"/>
        <path d="M22 68q-1-4 2-5 3 0 4 4Zm22-7q0-3 2-4 3 0 3 3Z" fill="#f1dfcb" stroke="#847a80" stroke-width="1"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "laojun-rock",
    page: "heritage",
    name: ["Laojun Rock Statue", "老君岩造像"],
    target: 45,
    tilt: 1.8,
    metric: "lightningSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 63q-1-6 6-8 2-6 8-3l10 7 19-7q7-4 11 1 10-1 11 7 4 6-7 9-29 6-55 0-4-2-3-6Z" fill="#a7c597"/>
        <path d="M14 60v-9l4-4h13l5 6-7 11Z" fill="#989d98"/>
        <path d="M23 51q3-12 13-15l12-1q5 4 8 12 5-1 8 5 5 7 4 12-9 6-23 4-17 2-24-3 0-4 5-7Z" fill="#b9bdb2"/>
        <path d="M23 64q8-3 15-2 8 0 11-4 7-8 14-6 5 7 5 12-9 6-23 4-17 2-22-4Z" fill="#969f9c" stroke="none"/>
        <path d="M29 44q-2 3-2 6-7-2-8 1-1 4 6 5 8 2 12-5m13-7q0 5 4 8 5-2 7 1 2 3-4 5-6 2-10-1" fill="#c5c6b9"/>
        <path d="M31 26q-4-4-6 0-1 7 3 12 3 2 5-3m17-9q4-4 6 0 1 7-3 12-3 2-5-3" fill="#aeb5ac"/>
        <path d="M30 22c1-12 20-14 22-1l-1 12q-3 9-11 9-8-1-10-10Z" fill="#d0cfc0"/>
        <path d="M35 34q3-2 6-1 3-1 6 2-1 13-10 17 2-4 0-7-4-4-2-11Z" fill="#a6ada7"/>
        <path d="M33 25q2-2 5 0m5 0q3-2 5 0m-14 3q1.5 1 3 0m7 0q1.5 1 3 0m-7 0-1 3 2 .5m-3 5q3 1.8 6-.5m-8 22q5 0 8-3" fill="none" stroke="#66626b" stroke-width="1.15"/>
        <path d="m17 63 2 1m36 1 2-1m-5-2 1-.5m-15-42 2-1" stroke="#eff0df" stroke-width="1.2"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "confucius-temple",
    page: "heritage",
    name: ["Quanzhou Confucius Temple", "泉州府文庙"],
    target: 25,
    tilt: -2,
    metric: "overTenAddSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 58h56l5 9-6 4H13l-6-4Z" fill="#cfbdab"/>
        <path d="M22 59h36l6 11H16Z" fill="#efe0c7"/>
        <path d="M20 63h40m-42 4h44" fill="none" stroke="#9d8583" stroke-width="1.2"/>
        <path d="M14 40h52v19H14Z" fill="#e7aa82"/>
        <path d="M18 45h44v13H18Z" fill="#97595c" stroke="none"/>
        <path d="M32 57V42h16v15Z" fill="#644b60"/>
        <path d="M14.5 44v14m7.3-14v14m7.3-14v14m7.3-14v14m7.2-14v14m7.3-14v14m7.3-14v14m7.3-14v14" stroke="#a45355" stroke-width="2.2"/>
        <path d="M22 26h36v13H22Z" fill="#a75d5f"/>
        <path d="M7 41q7 0 15-10h36q8 10 15 10l-7 4H14Z" fill="#e7ad50"/>
        <path d="M14 41h52M22 40l7-8m2 8 3-8m15 8-3-8m12 8-7-8" fill="none" stroke="#ffdb7d" stroke-width="1.4"/>
        <path d="M14 27q10-1 16-11 10 2 20 0 6 10 16 11l-8 4H22Z" fill="#f3ba59"/>
        <path d="M22 27h36m-28-1 5-8m15 8-5-8" fill="none" stroke="#ffdf87" stroke-width="1.3"/>
        <path d="M31 16v-3m18 3v-3" stroke="#ae6c4c" stroke-width="1.5"/>
        <rect x="33" y="43" width="14" height="5.5" rx="1" fill="#57778a" stroke-width="1.1"/>
        <path d="M36 45.6h1m2.5 0h1m2.5 0h1" stroke="#ffde87" stroke-width="1.2"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "jiuri-inscriptions",
    page: "heritage",
    name: ["Jiuri Wind Inscriptions", "九日山祈风石刻"],
    target: 600,
    tilt: 2,
    metric: "stars",
    art: `
      <g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 60l3-27 10-15 16-5 13 4 6 11 3 19 9 8 2 10-12 5H19l-9-5Z" fill="#d8b49a"/>
        <path d="m39 13 13 4 6 11 3 19 9 8 2 10-12 5-9-6 4-14-4-16 1-8Z" fill="#b58b7d" stroke="none"/>
        <path d="m13 34 9-5 4-12m24 5-4 9 7 8m-40 9 5 4-2 9m19-2 5-4 8 2" fill="none" stroke="#a37b74" stroke-width="1.25"/>
        <path d="m22 35 8-3 1 19-10 3Zm12-11 11-3 4 6-1 24-14 2Z" fill="#b99182" stroke="none"/>
        <g fill="none" stroke="#655063" stroke-width="1">
          <path d="m23 38 3-1m-3 5 4-1m-4 5 4-1m-3 4 3-1m9-22v3m0 2v2m.5 2v3m0 2v3m0 2v3"/>
          <path d="m39.5 26 1 1m-1.5 2h3l-2 3m.5-2v6m0-5 1.5 1m1-4 3-1m-3 1v4l-1 2m1-3h3m-1 0v5"/>
          <path d="M39 47h.1l.5-7h6v5l1 2 1-1m-7-4 3-1m-3 3h3v2h-3Zm1.5-2v5m-2 1 4-.5"/>
        </g>
        <path d="M12 61q3-5 8-3 5-2 10 2l6 3q6-5 13-3 5-7 11-6 9-2 12 5 4 6-4 9-25 6-52 0-6-1-4-7Z" fill="#9bb894"/>
        <path d="M57 17h12q6 0 5-4-1-3-4-2m-9 11h10m-10 5h6q5 0 3 4" fill="none" stroke="#6eb5b0" stroke-width="1.7"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "flower-wreath",
    page: "streets",
    name: ["Xunpu Flower Wreath", "蟳埔簪花围"],
    target: 160,
    tilt: 2.1,
    metric: "stars",
    art: `
      <g stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 68q0-10 13-14l6-2h10l6 2q13 4 13 14-10 5-24 5t-24-5Z" fill="#83c4cb"/>
        <path d="M31 55l14 8-11 9m15-17-5 5" fill="none" stroke="#e8f8eb" stroke-width="3"/>
        <path d="M35 48h10v9l-5 4-5-4Z" fill="#f2ad92"/>
        <path d="M20 40q-4-12 8-19-2-11 7-14 12-4 17 8l-2 7q14 4 11 19l-9 11H29Z" fill="#514252"/>
        <path d="M29 15q5-7 13-5m-10 8q6-5 14-4" fill="none" stroke="#886575" stroke-width="1.3"/>
        <path d="M21 41q-6-3-5 3 1 5 6 5m36-8q6-3 5 3-1 5-6 5" fill="#f4b699"/>
        <path d="M21 39q10-2 16-10 9 8 22 9v6q-2 12-19 13-15-1-19-12Z" fill="#ffdab8"/>
        <path d="M15 33q4-10 15-11 9-7 17-4 9 1 18 12l-4 8q-11-8-20-10-12 0-24 12Z" fill="#78ad85"/>
        <path d="m45 18 14-8q2-1 3 1l-1 2-14 9Z" fill="#fff0c9" stroke-width="1.3"/>
        <g stroke-width="1.25">
          <g transform="translate(18 33) scale(.88)" fill="#ffacc0">${WREATH_FLOWER}</g>
          <g transform="translate(25 24)" fill="#ff8c94">${WREATH_FLOWER}</g>
          <g transform="translate(36 21) scale(.9)" fill="#fff3cf">${WREATH_FLOWER}</g>
          <g transform="translate(46 20) scale(.83)" fill="#fbb264">${WREATH_FLOWER}</g>
          <g transform="translate(55 24)" fill="#f68aa9">${WREATH_FLOWER}</g>
          <g transform="translate(62 33) scale(.87)" fill="#ffe5a6">${WREATH_FLOWER}</g>
          <g transform="translate(32 28) scale(.63)" fill="#f8d5ef">${WREATH_FLOWER}</g>
          <g transform="translate(47 28) scale(.7)" fill="#fff2d4">${WREATH_FLOWER}</g>
        </g>
        <path d="M30 42q1.6-2 3.2 0m13.5 0q1.6-2 3.2 0M38 47q2 2.4 4.5 0" fill="none" stroke-width="1.45"/>
        <ellipse cx="28.3" cy="46" rx="2.7" ry="1.4" fill="#f7a3a1" stroke="none"/>
        <ellipse cx="51.5" cy="46" rx="2.7" ry="1.4" fill="#f7a3a1" stroke="none"/>
        <circle cx="19.5" cy="49" r="1.7" fill="#ffe08c" stroke-width="1.05"/>
        <circle cx="60.4" cy="49" r="1.7" fill="#ffe08c" stroke-width="1.05"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "mianxianhu",
    page: "streets",
    name: ["Vermicelli Soup", "面线糊"],
    target: 35,
    tilt: -2.1,
    metric: "totalSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 41q-5-1-4-8l4-9q3-5 6-3 3 1 1 6l-4 13Z" fill="#e69b52"/>
        <path d="M18 41q-3-4 0-10l6-10q3-4 6-2 2 2 0 6l-7 16Z" fill="#f0b965"/>
        <path d="m15 31 3-6m4 6 5-9" stroke="#ffda87" stroke-width="1.25"/>
        <path d="M34 32q-3-3 0-6t0-7m9 10q-3-3 0-6t0-7" fill="none" stroke="#ce9e98" stroke-width="1.65"/>
        <path d="M12 43q1 15 14 23h26q14-7 17-23Z" fill="#e6f2ef"/>
        <path d="M17 53q10 8 24 8 13 0 22-8-3 9-11 13H26q-6-5-9-13Z" fill="#adcecf" stroke="none"/>
        <path d="M26 66h26l-2 4H28Z" fill="#abcdd0"/>
        <ellipse cx="40.5" cy="43" rx="28.5" ry="10" fill="#fff0cc"/>
        <path d="M20 42q6-4 14-2t13 0m-24 6q6-4 16-1 9 3 17-1m-27 5q7-2 13-.5 9 2 19-2" fill="none" stroke="#d8aa72" stroke-width="1.15"/>
        <path d="m38 37 5-1 3 2-5 2Zm15 3 4-1 4 2-2 2-5-.5Z" fill="#d49a72" stroke="#ae765c" stroke-width=".9"/>
        <path d="M33 40q-6-4-6 1 2 2 5 1-2 4 2 4 2-2 1-4 5 2 5-1-1-2-5-1 1-4-2-4-2 1 0 4Z" fill="#72b684" stroke="none"/>
        <path d="m49 41 19-23m-16 25 23-22" stroke="#784e56" stroke-width="2.25"/>
        <path d="M26 57v.1m28-.1v.1" stroke="#538397" stroke-width="2.8"/>
        <path d="M38 59q2.5 2.8 5 0" fill="none" stroke="#538397" stroke-width="1.45"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "ginger-duck",
    page: "streets",
    name: ["Ginger Duck", "姜母鸭"],
    target: 35,
    tilt: 1.8,
    metric: "teenSubSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 43q-9-4-13 0-4 5 2 9 4 3 10 1m43-10q9-4 13 0 4 5-2 9-4 3-10 1" fill="none" stroke-width="4"/>
        <path d="M19 43q-9-4-13 0-4 5 2 9 4 3 10 1m43-10q9-4 13 0 4 5-2 9-4 3-10 1" fill="none" stroke="#a87472" stroke-width="2"/>
        <path d="M13 43q1 21 13 26 13 4 28 0 13-4 13-26Z" fill="#9c6870"/>
        <path d="M16 51q8 9 24 10 14 0 24-10m-44 8q4 4 10 6" fill="none" stroke="#d69b86" stroke-width="1.6"/>
        <ellipse cx="40" cy="43" rx="27" ry="11" fill="#77505c"/>
        <path d="M20 43q9-9 20-8 10-2 21 7-5 8-22 8-14 0-19-7Z" fill="#b87952" stroke="none"/>
        <path d="M29 27q-5-5 0-10m10 7q-4-4 0-10" fill="none" stroke="#dba999" stroke-width="1.6"/>
        <path d="m53 30 5-8q-1-5 3-5 3 0 3 3 4-2 5 1 2 5-4 5l-6 8Z" fill="#ffdfb0"/>
        <path d="M37 43c-3-4 0-9 5-10l12-5 8 5-7 7c-2 6-13 9-18 3Z" fill="#cd8050"/>
        <path d="M42 37q4-1 7-3m-10 7q2 2 6 2" fill="none" stroke="#eeb080" stroke-width="1.4"/>
        <path d="M21 40q-4-1-2-4l6-3q-4-2-2-5 2-2 5 1l3 4 5-2q4 0 4 3-1 3-6 4l-3 4q-4 2-6-1Z" fill="#efb864"/>
        <path d="M23 45q2-5 8-2 3 2 0 4-5 1-8-2Zm22 4q3-4 7-4 5 1 1 4-4 2-8 0Z" fill="#ffd987" stroke="#9a645c" stroke-width="1.1"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "tusun-jelly",
    page: "streets",
    name: ["Tusun Jelly", "土笋冻"],
    target: 15,
    tilt: -1.7,
    metric: "crossTenSubSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 52q0 15 29 17 28 1 36-13l1-5Z" fill="#8cbfb4"/>
        <ellipse cx="40" cy="51" rx="33" ry="13" fill="#d9efe1"/>
        <ellipse cx="40" cy="51.5" rx="27" ry="9" fill="#f1fae9" stroke="#a4cabb" stroke-width="1.2"/>
        <path d="M56 34q1 8 9 8t9-8Z" fill="#b6d6d7"/>
        <ellipse cx="65" cy="34" rx="9" ry="4.2" fill="#89545b"/>
        <path d="m62 32 2-.5m2 3 2-.7" stroke="#ecc99a" stroke-width="1.15"/>
        <path d="M14 46c-1-7 3-15 11-16 8-1 13 5 14 12 0 6-23 10-25 4Z" fill="#e5d7b6" fill-opacity=".92"/>
        <path d="M33 39c-1-9 3-16 10-17 9-1 14 8 15 15 0 6-23 9-25 2Z" fill="#f1e5c8" fill-opacity=".93"/>
        <path d="M29 54c-1-8 6-17 15-17 10 0 16 8 17 15 0 8-30 10-32 2Z" fill="#eadabd" fill-opacity=".93"/>
        <path d="M16 44q3 3 13 0m6-8q6 2 14 0m-17 17q9 6 24-1" fill="none" stroke="#b6c5a5" stroke-width="1.65"/>
        <path d="M20 42q2-3 5-2t5-3m8-3q2-4 5-2 3 2 6-2m-13 20q3-5 7-3 4 1 7-4m-4 9q4 1 7-2" fill="none" stroke="#98766d" stroke-width="1.65"/>
        <path d="M18 38q1-3 4-4m15-4q1-4 5-5m-8 21q2-4 7-5m13 6 1.5 2" fill="none" stroke="#ffffec" stroke-width="2"/>
        <path d="m65 46 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#fffbee" stroke="#acbca0" stroke-width=".9"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "four-fruit-soup",
    page: "streets",
    name: ["Four-Fruit Soup", "四果汤"],
    target: 200,
    prerequisites: ["quanzhou-flower-wreath", "quanzhou-tusun-jelly"],
    tilt: 2.2,
    metric: "stars",
    art: `
      <g stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="m57 36 12-22q1-3 4-2 2 1 1 4L62 39Z" fill="#a4cad6"/>
        <path d="M35 58h10l2 7 9 2q2 1 0 3-16 4-32 0-2-2 0-3l9-2Z" fill="#b8e8e8"/>
        <path d="M14 37q2 22 17 26 9 3 18 0 15-4 17-26Z" fill="#bbe4ed"/>
        <path d="M19 46q12 6 22 5t20-5q-5 14-20 15T19 46Z" fill="#d4f4e9" stroke="none"/>
        <ellipse cx="40" cy="37" rx="26" ry="10.5" fill="#e7fbf2"/>
        <path d="M20 37q2-9 11-9 2-6 9-6 6 0 8 5 10-2 12 9-15 10-40 1Z" fill="#e3f8f5" stroke="#94c6ce" stroke-width="1.15"/>
        <g stroke-width="1.15">
          <path d="m20 32 7-5 8 2 1 6-7 3-8-2Z" fill="#f58e9a"/>
          <path d="m22 35 7 2 6-2" fill="none" stroke="#73aa83" stroke-width="1.55"/>
          <path d="m38 28 6-5 7 3-1 6-7 2-5-2Z" fill="#ffcf6b"/>
          <path d="m38 28 5 2 8-4" fill="none" stroke="#e59e55"/>
          <path d="m48 34 6-5 7 2 1 7-7 4-7-3Z" fill="#8a7491"/>
          <path d="m48 34 7 2 6-5m-6 5v6" fill="none" stroke="#66566f"/>
          <ellipse cx="34" cy="40" rx="5" ry="3.5" fill="#c2a6e6"/>
          <ellipse cx="43" cy="41.5" rx="4.5" ry="3.2" fill="#f7b6a6"/>
          <path d="m22 40 6-1 2 4-5 2-4-2Z" fill="#c9eee5" stroke="#80bdb9"/>
        </g>
        <path d="M22 49q2 7 8 10m17 1q6-2 9-6m-20 14h7" fill="none" stroke="#fffef6" stroke-width="1.75"/>
        <path d="m12 21 1.2 3.3 3.3 1.2-3.3 1.2L12 30l-1.2-3.3-3.3-1.2 3.3-1.2Z" fill="#ffde83" stroke="#aa816e" stroke-width="1.1"/>
      </g>
    `,
  }),
  quanzhouSticker({
    id: "marionette",
    page: "streets",
    name: ["Quanzhou Marionette", "泉州提线木偶"],
    target: 20,
    prerequisites: ["quanzhou-confucius-temple", "quanzhou-luoyang-bridge"],
    tilt: -2.2,
    metric: "addSolved",
    art: `
      <g stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="m19 12-2 39M39 11v18m21-18 5 32M45 11l11 52" fill="none" stroke="#80677a" stroke-width="1.25"/>
        <path d="M16 9q19-2 44 0 4 0 4 3l-2 2q-19-2-46 0-2-2 0-5Z" fill="#d9a17b"/>
        <path d="m31 12 10-6 7 1-9 6Z" fill="#f0bf8f" stroke-width="1.25"/>
        <path d="M30 59l-2 8-5 4q1 3 8 2l5-5 1-7m8-2 7 4 3 7q3 2 7-2l-2-3-3-7-8-4" fill="#62546b"/>
        <path d="M28 44l6-4h13l8 3 6-5 5 4q-2 10-12 10l-5-2q-1 5 3 11-12 7-26 0l4-10q-8 7-15 2l2-6q6 0 11-3Z" fill="#d96e73"/>
        <path d="M21 47l-1 7m37-11 4 6m-34 10q12 4 23 0" fill="none" stroke="#ffd687" stroke-width="2"/>
        <path d="M35 42h11l-2 9 3 10q-8 3-14 0l3-10Z" fill="#78b4a8"/>
        <path d="m39.5 51 3 3-3 3-3-3Z" fill="#ffe19a" stroke-width=".95"/>
        <circle cx="16" cy="49.5" r="2.9" fill="#eeb890" stroke-width="1.2"/>
        <circle cx="64.5" cy="41" r="2.9" fill="#eeb890" stroke-width="1.2"/>
        <path d="M30 31q0-8 10-8 9 0 9 9v3q-1 8-9 9-8-1-10-9Z" fill="#ffdab6"/>
        <path d="M24 30l5-5 2-6q8 3 17 0l2 6 5 5-6 3q-9-5-19 0Z" fill="#639f99"/>
        <path d="M28 29q12-6 23 0" fill="none" stroke="#ffda82" stroke-width="1.65"/>
        <circle cx="31" cy="20" r="2.5" fill="#f38b93" stroke-width="1.25"/>
        <circle cx="39.5" cy="22" r="2.7" fill="#ffd982" stroke-width="1.25"/>
        <circle cx="48" cy="20" r="2.5" fill="#f38b93" stroke-width="1.25"/>
        <path d="m34 34 2.5-.3m6 0 2.5.3m-7 4q1.4 1.7 3.2 0" fill="none" stroke-width="1.1"/>
        <path d="m33.5 37 2 .3m8 0 2-.3" stroke="#ed8b8d" stroke-width="1.35"/>
      </g>
    `,
  }),
];
