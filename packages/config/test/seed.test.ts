import { describe, expect, it } from "vitest";
import {
  areasSeedSchema,
  homeSeedSchema,
  pagesSeedSchema,
  photosSeedSchema,
  teamSeedSchema,
} from "../src/seed.ts";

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

  it("requires credit, source and licence for every photo, and keeps files in assets/", () => {
    const photo = {
      id: "town",
      file: "assets/photos/town.jpg",
      alt: "The town",
      credit: { name: "A Photographer" },
      source: { name: "Unsplash", url: "https://unsplash.com/photos/x" },
      license: "Unsplash License",
    };
    expect(photosSeedSchema.safeParse([photo]).success).toBe(true);
    expect(photosSeedSchema.safeParse([{ ...photo, file: "../town.jpg" }]).success).toBe(false);
    expect(photosSeedSchema.safeParse([{ ...photo, license: "" }]).success).toBe(false);
  });

  it("fills empty area guide parts and page sections", () => {
    const [guide] = areasSeedSchema.parse([{ slug: "town" }]);
    expect(guide).toMatchObject({ body: [], facts: [], gallery: [] });
    const page = { title: "T", lede: "L" };
    const pages = pagesSeedSchema.parse({
      about: page,
      buying: page,
      selling: page,
      contact: page,
    });
    expect(pages.buying.steps).toEqual([]);
  });
});
