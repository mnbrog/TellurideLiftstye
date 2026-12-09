/** MapLibre style for every map. OpenFreeMap is free and needs no key. */
export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";

/** A listing as the search map needs it: small enough to send every result. */
export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  /** Compact price for the pill, e.g. "$3.25M". */
  label: string;
  title: string;
  facts: string;
  price: string;
  href: string;
  photo?: { url: string; blur?: string; alt: string };
  /** The address is hidden and the pin was moved; draw it softer. */
  approximate: boolean;
}

/**
 * Elevation tiles for hillshading (Terrarium encoding). Defaults to the free
 * AWS Open Data terrain tiles; set NEXT_PUBLIC_MAP_TERRAIN_TILES to "off" to drop it.
 */
export const MAP_TERRAIN_TILES =
  process.env.NEXT_PUBLIC_MAP_TERRAIN_TILES === "off"
    ? ""
    : process.env.NEXT_PUBLIC_MAP_TERRAIN_TILES ||
      "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
