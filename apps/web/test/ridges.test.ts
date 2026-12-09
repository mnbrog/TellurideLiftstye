import { describe, expect, it } from "vitest";
import { hashSeed, ridgePaths, rng } from "@/lib/ridges";

const opts = { width: 1440, height: 400, layers: 4 };

function points(d: string): Array<[number, number]> {
  return [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

describe("ridge artwork", () => {
  it("draws the same skyline for the same seed, and a different one for another", () => {
    expect(ridgePaths("jw-group", opts)).toEqual(ridgePaths("jw-group", opts));
    expect(ridgePaths("jw-group", opts)).not.toEqual(ridgePaths("ouray-demo", opts));
  });

  it("draws one closed path per layer, inside the box", () => {
    const paths = ridgePaths("jw-group", opts);
    expect(paths).toHaveLength(4);
    for (const d of paths) {
      expect(d.startsWith("M0,400")).toBe(true);
      expect(d.endsWith("Z")).toBe(true);
      for (const [x, y] of points(d)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1440);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(400);
      }
    }
  });

  it("puts back layers higher than front layers", () => {
    const [back, , , front] = ridgePaths("jw-group", opts).map((d) =>
      Math.min(...points(d).map(([, y]) => y)),
    );
    expect(back!).toBeLessThan(front!);
  });

  it("has a stable hash and a PRNG in [0, 1)", () => {
    expect(hashSeed("a")).toBe(hashSeed("a"));
    const r = rng(42);
    for (let i = 0; i < 100; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
