import {christmasAccessories} from "../accessories/christmas.js";

const landscape = new URL("./christmas/snow-village.svg", import.meta.url).href;
const portrait = new URL("./christmas/snow-village-portrait.svg", import.meta.url).href;
const sleigh = new URL("./christmas/santa-sleigh.svg", import.meta.url).href;

const snowflake = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
  <path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7M9 3.8l3 2 3-2m-6 16.4 3-2 3 2M6.5 5.4l.3 3.6-3.2 1.6m16.8 2.8L17.2 15l.3 3.6m0-13.2L17.2 9l3.2 1.6M3.6 13.4 6.8 15l-.3 3.6"/>
</svg>`;

const snow = Array.from({length: 66}, (_, index) => {
  const detailed = index % 5 === 0;
  const size = detailed ? 7 + Math.random() * 7 : 2 + Math.random() * 3;
  const duration = (detailed ? 11 : 8) + Math.random() * 11;
  const delay = -Math.random() * duration;
  const x = Math.random() * 100;
  const opacity = .24 + Math.random() * .55;
  return `<span class="christmas-flake" style="--flake-x:${x.toFixed(1)}%;--flake-size:${size.toFixed(1)}px;--flake-duration:${duration.toFixed(1)}s;--flake-delay:${delay.toFixed(1)}s;--flake-opacity:${opacity.toFixed(2)}">${detailed ? snowflake : "<i></i>"}</span>`;
}).join("");

function present(position, colour) {
  return `<svg class="christmas-present christmas-present-${position}" viewBox="0 0 42 42">
    <path d="M21 14c-4-1-12-3-11-8 1-5 9-3 11 8Zm0 0c4-1 12-3 11-8-1-5-9-3-11 8Z" fill="#ffda79" stroke="#8b4c4d" stroke-width="2"/>
    <rect x="7" y="15" width="28" height="22" rx="4" fill="${colour}" stroke="#66415e" stroke-width="2.5"/>
    <rect x="5" y="13" width="32" height="8" rx="3" fill="${colour}" stroke="#66415e" stroke-width="2"/>
    <path d="M18 14h6v22h-6z" fill="#ffdd85"/><path d="M38 28q1 5 5 5-4 1-5 6-1-5-5-6 4 0 5-5Z" fill="#fff1be"/>
  </svg>`;
}

export default {
  id: "christmas",
  name: ["Christmas Village", "圣诞雪镇"],
  preview: landscape,
  loginMusic: "christmasSetup",
  accessories: christmasAccessories,
  sky: "linear-gradient(#182947, #31476e 44%, #677f9a 73%, #a1b7ca)",
  endingSky: "linear-gradient(transparent 40%, #ffdc9f48 100%)",
  listeningLight: "radial-gradient(ellipse at 50% 53%, #fff4cf3d, transparent 65%)",
  artwork(container) {
    container.innerHTML = `
      <picture class="christmas-village">
        <source media="(orientation: portrait)" srcset="${portrait}">
        <img src="${landscape}" alt="">
      </picture>
      <div class="christmas-weather">
        <div class="christmas-snow">${snow}</div>
        <div class="christmas-flight"><img src="${sleigh}" alt="" width="464" height="152"></div>
        ${present("first", "#e65d6c")}
        ${present("second", "#63b98b")}
      </div>
    `;
  },
};
