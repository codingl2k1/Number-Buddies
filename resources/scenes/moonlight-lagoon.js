export default {
  id: "lagoon",
  name: ["Moonlight Lagoon", "月光湖畔"],
  preview: "./resources/scenes/lagoon-preview.png",
  sky: "linear-gradient(#89a4df, #bec7f1 49%, #ece4f5 73%, #ffe8d7)",
  endingSky: "linear-gradient(#7893d0, #aba8e2 50%, #ece0ef 74%, #ffdfc3)",
  listeningLight: "radial-gradient(ellipse at 50% 55%, #fff0cd 0%, #ffe0cb8c 33%, transparent 73%)",
  artwork: `<style>
    .lagoon-moon-glow { opacity: 0; transition: opacity .4s ease-out; }
    body:has(.game[data-phase="correct"]:not([hidden])) .lagoon-moon-glow { opacity: .95; }
    .lagoon-star { animation: lagoon-twinkle 3.4s ease-in-out infinite alternate; }
    .lagoon-star:nth-of-type(3n) { animation-delay: -1.8s; }
    .lagoon-star:nth-of-type(even) { animation-duration: 4.7s; }
    .lagoon-waves { animation: lagoon-tide 10s ease-in-out infinite alternate; }
    .lagoon-waves:nth-of-type(even) { animation-delay: -5s; }
    .lagoon-boat { transform-box: fill-box; transform-origin: 50% 86%; animation: lagoon-drift 6s ease-in-out infinite alternate; }
    @keyframes lagoon-twinkle { from { opacity: .47; } to { opacity: 1; } }
    @keyframes lagoon-tide { to { transform: translateX(19px); opacity: .56; } }
    @keyframes lagoon-drift { from { transform: translate(-6px, 2px) rotate(-4deg); } to { transform: translate(14px, -2px) rotate(4deg); } }
  </style>
  <svg class="scene-backdrop" viewBox="0 0 1440 540" preserveAspectRatio="xMidYMin slice">
    <defs>
      <radialGradient id="lagoon-moonlight"><stop stop-color="#fff6d8" stop-opacity=".68"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
      <symbol id="lagoon-sparkle" viewBox="0 0 24 24">
        <path d="M12 0q1 11 12 12-11 1-12 12-1-11-12-12Q11 11 12 0Z"/>
      </symbol>
    </defs>
    <circle cx="164" cy="131" r="100" fill="url(#lagoon-moonlight)"/>
    <circle class="lagoon-moon-glow" cx="164" cy="131" r="125" fill="url(#lagoon-moonlight)"/>
    <path d="M172 70c-40-3-69 27-67 65 2 33 31 59 64 57 20-1 40-15 47-34-32 10-59-8-64-34-4-20 4-39 20-54Z" fill="#fff4d4" stroke="#fffbe7" stroke-width="3"/>
    <path d="M122 137q4 7 8 0m10 9q4 7 8 0m-17 1q2 6 7 4" fill="none" stroke="#75628c" stroke-width="2.1" stroke-linecap="round"/>
    <ellipse cx="121" cy="148" rx="4.5" ry="2.5" fill="#f7b7ae"/>
    <ellipse cx="149" cy="154" rx="4.5" ry="2.5" fill="#f7b7ae"/>
    <g fill="#fff1d7">
      <use class="lagoon-star" href="#lagoon-sparkle" x="46" y="67" width="14" height="14"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="234" y="113" width="20" height="20"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="364" y="87" width="13" height="13"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="552" y="157" width="12" height="12"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="616" y="66" width="14" height="14"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="729" y="93" width="16" height="16"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="795" y="52" width="11" height="11"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="1080" y="101" width="18" height="18"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="1263" y="150" width="22" height="22"/>
      <use class="lagoon-star" href="#lagoon-sparkle" x="1351" y="81" width="12" height="12"/>
    </g>
    <g fill="#f6f3ff" opacity=".86">
      <circle cx="285" cy="65" r="2.8"/><circle cx="313" cy="152" r="3.6"/><circle cx="495" cy="114" r="2.6"/>
      <circle cx="650" cy="111" r="3.1"/><circle cx="696" cy="70" r="2.4"/><circle cx="772" cy="133" r="3.3"/>
      <circle cx="877" cy="83" r="2.8"/><circle cx="1027" cy="62" r="3.1"/><circle cx="1194" cy="88" r="2.5"/>
      <circle cx="1301" cy="116" r="3.4"/><circle cx="1385" cy="177" r="2.6"/>
    </g>
    <path d="M1148 125q54-32 88-22-39 0-82 27c-4 2-8-2-6-5Z" fill="#f9eeff" opacity=".63"/>
    <circle cx="1150" cy="128" r="4" fill="#fffbec"/>
    <path d="M0 305q102-12 279 9T591 309M986 264q111 15 290-4t178 6" stroke="#f7f0ff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".3"/>
  </svg>
  <svg class="scene-foreground" viewBox="0 0 1440 290" preserveAspectRatio="none">
    <defs>
      <linearGradient id="lagoon-water" x2="0" y2="1"><stop stop-color="#95cce2"/><stop offset=".5" stop-color="#7ebacb"/><stop offset="1" stop-color="#73a9bf"/></linearGradient>
      <symbol id="lagoon-pine" viewBox="0 0 54 83">
        <path d="M28 83V46" stroke="#645c8c" stroke-width="5" stroke-linecap="round"/>
        <path d="M27 1q8 18 21 29l-9-1 12 15-10-1 13 16q-24 7-53 0l13-16-11 1 13-15-10 1Q19 18 27 1Z" fill="currentColor"/>
      </symbol>
      <symbol id="lagoon-lily" viewBox="0 0 65 28">
        <path d="M32 23c-15-1-27-5-29-13 4-5 20-7 30-5l-6 11 20-10c8 1 13 4 15 9-1 6-15 9-30 8Z" fill="#7ebcaa" stroke="#5e9c93" stroke-width="1.5"/>
      </symbol>
    </defs>
    <path d="M0 91Q158 17 272 100T508 115q102-37 213 9 116-66 256-42 247 22 463-57v265H0Z" fill="#c3b5df"/>
    <path d="M0 119q152 3 268 28 126 12 251-22 137-32 236 12 116-51 290-39 229 14 395-31v223H0Z" fill="#a7a1d0"/>
    <g color="#9a93c4">
      <use href="#lagoon-pine" x="51" y="55" width="41" height="61"/>
      <use href="#lagoon-pine" x="101" y="61" width="48" height="69"/>
      <use href="#lagoon-pine" x="1213" y="48" width="39" height="58"/>
      <use href="#lagoon-pine" x="1253" y="24" width="51" height="72"/>
      <use href="#lagoon-pine" x="1334" y="29" width="34" height="51"/>
    </g>
    <path d="M0 151q201-26 391-4t387 2q130-37 295-18t367-4v163H0Z" fill="url(#lagoon-water)"/>
    <g stroke="#ddf3ee" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8">
      <path class="lagoon-waves" d="M30 182q35-5 69-1m60-7q44-5 93 1m124 22q82-9 158-3m72-23q43-3 85 1m277 49q83-6 187-1m34-44q56-5 112 2"/>
      <path class="lagoon-waves" d="M111 234q53 4 105-2m21 14q44 4 88 0m174-16q32-6 65-2m159 29q60 4 121 0m195-43q50-5 96 0m97 31q50 1 95-6"/>
    </g>
    <g fill="#ffe8d6" opacity=".73">
      <ellipse cx="174" cy="195" rx="23" ry="2.4"/><ellipse cx="182" cy="207" rx="32" ry="2.4"/><ellipse cx="192" cy="221" rx="45" ry="2.3"/>
    </g>
    <g transform="translate(1062 169)">
      <g class="lagoon-boat">
        <ellipse cx="0" cy="51" rx="41" ry="5" fill="#e2f3ec" opacity=".65"/>
        <path d="M-31 33q33 4 65-1L21 44q-17 7-42 0Z" fill="#a997d4" stroke="#786b9f" stroke-width="2" stroke-linejoin="round"/>
        <path d="M0 31V-7" fill="none" stroke="#786b9f" stroke-width="2" stroke-linecap="round"/>
        <path d="M4-4q9 9 23 32H4Z" fill="#fff4d6" stroke="#fdf5e3" stroke-linejoin="round"/>
        <path d="m-4 4-18 24h18Z" fill="#f7bac7"/>
      </g>
    </g>
    <path d="M0 232q51-23 118 1 41 14 70 57H0Zm1440-14q-64-14-118 20-32 15-48 52h166Z" fill="#7696b8"/>
    <path d="M0 256q51-20 93 7 23-10 51 27H0Zm1440-2q-44-22-87 6-17-4-44 30h131Z" fill="#6d86a9"/>
    <g fill="none" stroke="#506f98" stroke-width="3" stroke-linecap="round">
      <path d="M40 271q-5-33-22-36m18 7q13 9 11 29m-4 2q8-27 25-28M1378 275q4-29 22-37m-19 16q-7-10-18-13m19 38q14-15 28-12"/>
    </g>
    <use href="#lagoon-lily" x="243" y="251" width="61" height="26"/>
    <use href="#lagoon-lily" x="1041" y="251" width="56" height="23"/>
    <use href="#lagoon-lily" x="1174" y="225" width="38" height="16"/>
    <path d="M274 256q-13-1-16-11 9-4 15 4-1-13 5-17 5 6 2 15 9-7 15-2-7 12-21 11Z" fill="#ffc7d2" stroke="#cf92a7" stroke-width="1.4"/>
  </svg>`,
};
