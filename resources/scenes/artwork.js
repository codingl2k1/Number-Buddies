async function loadLayeredArtwork(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Scene artwork request failed (${response.status})`);

  const svg = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
  const elements = [...svg.children];
  const layers = elements.filter(element => element.matches(".scene-backdrop, .scene-foreground"));
  if (!layers.length) throw new Error("Scene SVG has no artwork layers");

  // Inline the layers so their gradients and game-driven styles work in WebKit too.
  // The preview's positioning is replaced by the live scene layout in scene.css.
  for (const layer of layers) {
    for (const attribute of ["x", "y", "width", "height"]) layer.removeAttribute(attribute);
  }
  const styles = elements.filter(element => element.localName === "style");
  return [...styles, ...layers].map(element => element.outerHTML).join("");
}

export function layeredArtwork(url) {
  let loading;
  return async container => {
    const placeholder = document.createComment("Loading scene artwork");
    container.replaceChildren(placeholder);
    try {
      loading ??= loadLayeredArtwork(url);
      const artwork = await loading;
      if (placeholder.parentNode === container) container.innerHTML = artwork;
    } catch (error) {
      loading = null;
      console.warn("Could not load scene artwork", error);
    }
  };
}
