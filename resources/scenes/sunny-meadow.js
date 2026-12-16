export default {
  id: "meadow",
  name: ["Sunny Meadow", "阳光草地"],
  preview: "./resources/scenes/meadow-preview.png",
  sky: "linear-gradient(#a8e6ff 0%, #daf5ed 56%, #fff9db 79%)",
  endingSky: "linear-gradient(#bcecff 2%, #f9e5b7 61%, #ffd696 85%)",
  listeningLight: "radial-gradient(ellipse at 50% 55%, #fff8cd 0%, #ffedb28c 33%, transparent 73%)",
  artwork: `<style>
  .meadow-trail { opacity: 0; transition: opacity .55s ease-out; }
  body[data-screen="game"] .meadow-trail { opacity: 1; }
  .meadow-sun-glow { opacity: 0; transition: opacity .4s ease-out; }
  body:has(.game[data-phase="correct"]:not([hidden])) .meadow-sun-glow { opacity: .9; }
  .sun-rays { transform-origin: 140px 109px; animation: spin 20s linear infinite; }
  .cloud { animation: drift 24s ease-in-out infinite alternate; }
  .cloud:nth-of-type(even) { animation-duration: 34s; animation-delay: -14s; }
  .butterfly { animation: flutter 7s ease-in-out infinite alternate; }
  .butterfly.right { animation-delay: -3s; animation-duration: 9s; }
  .butterfly-wing { transform-box: fill-box; transform-origin: 100% 85%; animation: wingbeat .74s ease-in-out infinite alternate; }
  @keyframes flutter { from { transform: translate(-11px, 6px) rotate(-8deg); } 60% { transform: translate(8px, -13px) rotate(5deg); } to { transform: translate(24px, 1px) rotate(-4deg); } }
  @keyframes wingbeat { to { scale: .52 1; } }
  @keyframes spin { to { transform: rotate(1turn); } }
  @keyframes drift { from { transform: translateX(-18px); } to { transform: translateX(36px); } }
  </style>
  <svg class="scene-backdrop" viewBox="0 0 1440 540" preserveAspectRatio="xMidYMin slice">
    <defs>
      <radialGradient id="meadow-sun-halo"><stop stop-color="#fff4b8" stop-opacity=".85"/><stop offset="1" stop-color="#fff4b8" stop-opacity="0"/></radialGradient>
    </defs>
    <g opacity=".97">
      <circle class="meadow-sun-glow" cx="140" cy="109" r="96" fill="url(#meadow-sun-halo)"/>
      <g class="sun-rays" stroke="#ffd86a" stroke-width="8" stroke-linecap="round">
        <path d="M140 42v-11m0 156v-11M73 109H62m156 0h-11M92 61l-8-8m112 112-8-8m0-96 8-8M84 165l8-8"/>
      </g>
      <circle cx="140" cy="109" r="52" fill="#ffd93d"/>
      <circle cx="140" cy="109" r="46" fill="#ffe47a"/>
      <path d="M123 111q5-8 10 0m14 0q5-8 10 0m-23 8q6 9 12 0" fill="none" stroke="#765329" stroke-width="2.7" stroke-linecap="round"/>
      <ellipse cx="120" cy="118" rx="5" ry="3" fill="#f7a46c"/><ellipse cx="159" cy="118" rx="5" ry="3" fill="#f7a46c"/>
    </g>
    <g fill="white" opacity=".87">
      <g class="cloud"><path d="M323 137c-25 0-27-28-6-33 3-21 35-28 47-8 28-8 50 5 46 22 17 4 13 19-5 19Z"/></g>
      <g class="cloud"><path d="M637 73c-22 0-24-23-6-29 6-18 34-23 44-5 15-5 32 3 31 16 16-1 20 18 1 18Z"/></g>
      <g class="cloud"><path d="M1069 131c-30 0-33-25-12-34 2-27 41-34 55-10 23-7 43 6 42 25 17 0 20 19 1 19Z"/></g>
      <g class="cloud"><path d="M1284 72c-18 0-20-15-8-21 5-16 25-18 34-7 15-5 28 3 26 13 10 2 10 15-4 15Z"/></g>
    </g>
  </svg>
  <svg class="scene-foreground" viewBox="0 0 1440 270" preserveAspectRatio="none">
    <defs>
      <symbol id="meadow-flower" viewBox="0 0 36 48"><path d="M17 48c2-12 3-17 1-30m0 24C9 43 7 35 6 34c9-.5 10 4 12 8Zm2-5c4-8 9-7 12-8-1 6-6 9-12 8" stroke="#428956" stroke-width="2" fill="#77b766"/><path d="M18 11c-7-11-15 0-6 4-10 4-2 14 5 7 7 8 15-2 6-6 10-3 3-15-5-5Z" fill="var(--petal,#fffcec)"/><circle cx="18" cy="16" r="4.6" fill="#ffce5d"/></symbol>
      <linearGradient id="hill-soft" x2="0" y2="1"><stop stop-color="#c6f5b4"/><stop offset="1" stop-color="#a1dfa0"/></linearGradient>
      <linearGradient id="hill-front" x2="0" y2="1"><stop stop-color="#a4df75"/><stop offset="1" stop-color="#78cd60"/></linearGradient>
      <linearGradient id="trail-sand" x2="0" y2="1"><stop stop-color="#f4e5a3"/><stop offset="1" stop-color="#fff0b7"/></linearGradient>
    </defs>
    <path d="M0 126Q353-63 754 107T1440 61v209H0Z" fill="url(#hill-soft)"/>
    <path d="M0 187Q404 260 761 151T1440 142v128H0Z" fill="#9bdf82"/>
    <path d="M0 210Q305 122 630 216T1440 195v75H0Z" fill="url(#hill-front)"/>
    <g class="meadow-trail">
      <path d="M775 130c-5 20-96 30-104 47-13 26 106 39 135 93H646c15-29-68-57-51-85 13-23 141-39 171-55Z" fill="url(#trail-sand)" opacity=".88"/>
      <g fill="#f9f0c7" opacity=".8"><ellipse cx="678" cy="204" rx="6" ry="1.8"/><ellipse cx="689" cy="210" rx="3" ry="1"/><ellipse cx="726" cy="250" rx="9" ry="2.3"/><ellipse cx="739" cy="247" rx="4" ry="1.5"/></g>
    </g>
    <g fill="#66b778">
      <path d="M0 270v-46q14-15 31-4 17-21 38-4 17 4 12 23 32-9 46 31Z"/>
      <path d="M1440 270v-44q-20-18-37-4-14-23-42-10-17 5-19 26-31-8-47 32Z"/>
    </g>
    <g fill="#90ce7f">
      <path d="M0 270v-15q23-15 39 1 19-13 38 14Z"/>
      <path d="M1440 270v-15q-22-15-42 3-18-15-41 12Z"/>
    </g>
    <g stroke="#57a85d" fill="none" stroke-width="3" stroke-linecap="round" opacity=".72">
      <path d="M45 241q-2-12-7-16m8 16q3-12 8-13m191-28q1-8 8-12m-9 12q-1-9-6-13m460 46q-2-11-7-16m8 16q3-8 9-11m500 20q3-14 10-15m-11 15q-1-10-7-13m125 15q-3-12-8-16m9 16q2-9 8-10"/>
      <path d="M102 177q-5-10-10-11m11 11q2-11 9-15m1213 14q1-11 6-14m-7 14q-3-8-10-10"/>
    </g>
    <g>
      <use href="#meadow-flower" x="75" y="193" width="36" height="48"/>
      <use href="#meadow-flower" x="102" y="214" width="25" height="34" style="--petal:#ffd1c7"/>
      <use href="#meadow-flower" x="287" y="214" width="20" height="27"/>
      <use href="#meadow-flower" x="1105" y="201" width="29" height="39" style="--petal:#ffd1c7"/>
      <use href="#meadow-flower" x="1282" y="191" width="37" height="50"/>
      <use href="#meadow-flower" x="1391" y="206" width="24" height="34" style="--petal:#fff2a7"/>
    </g>
    <g fill="#caeca9" opacity=".8"><ellipse cx="135" cy="242" rx="9" ry="2"/><ellipse cx="177" cy="215" rx="5" ry="2"/><ellipse cx="331" cy="237" rx="8" ry="2"/><ellipse cx="1240" cy="223" rx="8" ry="2"/><ellipse cx="1360" cy="238" rx="10" ry="2"/></g>
    <g transform="translate(208 151)">
      <g class="butterfly">
        <path class="butterfly-wing" d="M0 1C-14-2-17-18-7-15c5 2 7 9 7 16-13 10-17-3-8-3Z" fill="#f5a4b5" stroke="#b76c85" stroke-width="1.4"/>
        <path d="M0 1c2-9 8-15 12-10 3 5-1 12-12 10 13 5 7 13 2 6Z" fill="#ffd47d" stroke="#b27d40" stroke-width="1.4"/>
        <path d="M0-3 1 6m-1-9-2-4m2 4 3-4" fill="none" stroke="#725342" stroke-width="1.5" stroke-linecap="round"/>
      </g>
    </g>
    <g transform="translate(1206 139) scale(.85)">
      <g class="butterfly right">
        <path class="butterfly-wing" d="M0 1C-14-2-17-18-7-15c5 2 7 9 7 16-13 10-17-3-8-3Z" fill="#adadef" stroke="#7d70ab" stroke-width="1.4"/>
        <path d="M0 1c2-9 8-15 12-10 3 5-1 12-12 10 13 5 7 13 2 6Z" fill="#c8b9f6" stroke="#7d70ab" stroke-width="1.4"/>
        <path d="M0-3 1 6m-1-9-2-4m2 4 3-4" fill="none" stroke="#655077" stroke-width="1.5" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`,
};
