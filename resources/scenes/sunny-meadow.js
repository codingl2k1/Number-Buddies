import {layeredArtwork} from "./artwork.js";

const landscape = new URL("./sunny-meadow/landscape.svg", import.meta.url).href;

export default {
  id: "meadow",
  name: ["Sunny Meadow", "阳光草地"],
  preview: landscape,
  sky: "linear-gradient(#a8e6ff 0%, #daf5ed 56%, #fff9db 79%)",
  endingSky: "linear-gradient(#bcecff 2%, #f9e5b7 61%, #ffd696 85%)",
  listeningLight: "radial-gradient(ellipse at 50% 55%, #fff8cd 0%, #ffedb28c 33%, transparent 73%)",
  artwork: layeredArtwork(landscape),
};
