import { describe, expect, it } from "vitest";
import { homeSeedSchema, teamSeedSchema } from "../src/seed.ts";

describe("seed schemas", () => {
  it("accepts a home seed with only a hero, and fills empty sections", () => {
    const home = homeSeedSchema.parse({ hero: { heading: "Homes" } });
    expect(home.stats).toEqual([]);
    expect(home.services).toEqual([]);
    expect(home.testimonials).toEqual([]);
    expect(home.credentials).toEqual([]);
  });

  it("explains limits in plain words", () => {
    const five = Array.from({ length: 5 }, (_, i) => ({ value: String(i), label: `L${i}` }));
    const r = homeSeedSchema.safeParse({ hero: { heading: "Homes" }, stats: five });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Show at most four stats on the home page");
  });

  it("checks team phone numbers", () => {
    expect(teamSeedSchema.safeParse([{ name: "A", phone: "(970) 555-0100" }]).success).toBe(true);
    expect(teamSeedSchema.safeParse([{ name: "A", phone: "call me" }]).success).toBe(false);
  });
});
