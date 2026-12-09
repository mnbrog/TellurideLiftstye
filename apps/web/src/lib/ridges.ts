/**
 * Layered mountain ridgelines for hero and band artwork. The same seed (a
 * tenant slug) always draws the same skyline, so each realtor gets its own
 * silhouette without photos or per-tenant code. Output is plain SVG path data.
 */

export interface RidgeOptions {
  width: number;
  height: number;
  /** Number of layers, back to front. */
  layers: number;
}

/** FNV-1a hash of a string, as a 32-bit seed. */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small, fast, deterministic PRNG returning [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One ridge as heights across the width, by midpoint displacement: big peaks
 * first, then smaller and smaller jags, like a real skyline.
 */
function ridgeHeights(rand: () => number, segments: number, roughness: number): number[] {
  const pts = new Array<number>(segments + 1).fill(0);
  pts[0] = rand();
  pts[segments] = rand();
  let step = segments;
  let spread = 1;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < segments; i += step) {
      pts[i] = (pts[i - half]! + pts[i + half]!) / 2 + (rand() - 0.5) * spread;
    }
    step = half;
    spread *= roughness;
  }
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  return pts.map((p) => (max === min ? 0.5 : (p - min) / (max - min)));
}

/**
 * Closed SVG paths, back layer first. Back layers sit higher and are smoother;
 * front layers sit lower and are rougher. Every point stays inside the box.
 */
export function ridgePaths(seed: string, opts: RidgeOptions): string[] {
  const rand = rng(hashSeed(seed));
  const { width, height, layers } = opts;
  const segments = 64;
  const paths: string[] = [];
  for (let layer = 0; layer < layers; layer++) {
    const depth = layers === 1 ? 1 : layer / (layers - 1);
    // Back layers: tall range, top 10–55% of the box. Front: low hills, 55–90%.
    const top = height * (0.1 + 0.45 * depth);
    const amplitude = height * (0.45 - 0.2 * depth);
    const heights = ridgeHeights(rand, segments, 0.5 + 0.08 * depth);
    const coords = heights.map((h, i) => {
      const x = (i / segments) * width;
      const y = Math.min(height, top + (1 - h) * amplitude);
      return `${round(x)},${round(y)}`;
    });
    paths.push(`M0,${height} L${coords.join(" L")} L${width},${height} Z`);
  }
  return paths;
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
