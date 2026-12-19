import {layeredArtwork} from "./artwork.js";

const landscape = new URL("./moonlight-lagoon/landscape.svg", import.meta.url).href;

export default {
  id: "lagoon",
  name: ["Moonlight Lagoon", "月光湖畔"],
  preview: landscape,
  sky: "linear-gradient(#89a4df, #bec7f1 49%, #ece4f5 73%, #ffe8d7)",
  endingSky: "linear-gradient(#7893d0, #aba8e2 50%, #ece0ef 74%, #ffdfc3)",
  listeningLight: "radial-gradient(ellipse at 50% 55%, #fff0cd 0%, #ffe0cb8c 33%, transparent 73%)",
  artwork: layeredArtwork(landscape),
};
