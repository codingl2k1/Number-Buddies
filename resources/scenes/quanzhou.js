import {quanzhouAccessories} from "../accessories/quanzhou.js";
import {layeredArtwork} from "./artwork.js";

const landscape = new URL("./quanzhou/landscape.svg", import.meta.url).href;

export default {
  id: "quanzhou",
  name: ["Quanzhou", "泉州"],
  preview: landscape,
  accessories: quanzhouAccessories,
  sky: "linear-gradient(#a5ddec, #d8efe9 49%, #f7f3df 80%)",
  endingSky: "linear-gradient(#b7d4ea, #ffe2cf 53%, #f4e6ca 85%)",
  listeningLight: "radial-gradient(ellipse at 50% 63%, #fff8d6, #ffe5b975 41%, transparent 75%)",
  artwork: layeredArtwork(landscape),
};
