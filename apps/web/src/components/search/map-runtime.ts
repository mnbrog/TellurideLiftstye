// Loaded on demand by the map components, so MapLibre (and its CSS) never
// reach pages or visitors that don't show a map.
import maplibregl, { type Map as MlMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MAP_TERRAIN_TILES } from "@/lib/map-config";

export default maplibregl;

/**
 * Soft hillshading under the labels, so mountain towns read as mountains.
 * Colors come from the theme's CSS variables. Call after the style loads.
 */
export function addHillshade(map: MlMap) {
  if (!MAP_TERRAIN_TILES || map.getSource("terrain")) return;
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue("--t-color-ink").trim() || "#151515";
  const paper = css.getPropertyValue("--t-color-paper").trim() || "#ffffff";
  map.addSource("terrain", {
    type: "raster-dem",
    tiles: [MAP_TERRAIN_TILES],
    encoding: "terrarium",
    tileSize: 256,
    maxzoom: 14,
    attribution:
      '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>',
  });
  const firstSymbol = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
  map.addLayer(
    {
      id: "hillshade",
      type: "hillshade",
      source: "terrain",
      paint: {
        "hillshade-exaggeration": 0.45,
        "hillshade-shadow-color": ink,
        "hillshade-highlight-color": paper,
        "hillshade-accent-color": ink,
        "hillshade-illumination-direction": 315,
      },
    },
    firstSymbol,
  );
}

/** MapLibre opens the compact attribution expanded; start it folded (the ⓘ button shows it). */
export function collapseAttribution(container: HTMLElement) {
  container
    .querySelector(".maplibregl-ctrl-attrib.maplibregl-compact-show")
    ?.classList.remove("maplibregl-compact-show");
  container.querySelector(".maplibregl-ctrl-attrib-button")?.setAttribute("aria-expanded", "false");
}
