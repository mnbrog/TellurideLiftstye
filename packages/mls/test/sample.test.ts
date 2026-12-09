import { describe, expect, it } from "vitest";
import { sampleListings, type Listing } from "../src/index.ts";
import fixed from "../../../tenants/jw-group/sample/listings.json";

const input = {
  slug: "acme",
  city: "Ouray",
  state: "CO",
  areas: [
    { slug: "ouray", name: "Ouray" },
    { slug: "ridgway", name: "Ridgway" },
  ],
  center: [-107.67, 38.02] as const,
};

describe("sampleListings", () => {
  it("is the same on every run", () => {
    expect(sampleListings(input)).toEqual(sampleListings(input));
  });

  it("gives every area at least two listings, all marked as sample data", () => {
    const out = sampleListings(input);
    for (const a of input.areas)
      expect(out.filter((l) => l.area === a.slug).length).toBeGreaterThanOrEqual(2);
    for (const l of out) {
      expect(l.sample).toBe(true);
      expect(l.listOffice).toMatch(/demo data/);
      expect(l.address).toMatch(/Sample|Demo|Example|Placeholder|Mock|Draft/);
    }
  });

  it("keeps a tenant's fixed listings and tops up only the empty areas", () => {
    const listings = fixed.listings as Listing[];
    const out = sampleListings({
      ...input,
      areas: [{ slug: "telluride", name: "Telluride" }, ...input.areas],
      fixed: listings,
    });
    expect(out.slice(0, listings.length)).toEqual(listings);
    expect(out.filter((l) => l.area === "telluride").length).toBe(
      listings.filter((l) => l.area === "telluride").length,
    );
  });

  it("writes remarks without hype words", () => {
    const text = sampleListings({ ...input, perArea: 10 })
      .map((l) => l.remarks)
      .join(" ")
      .toLowerCase();
    for (const word of ["stunning", "nestled", "boasts", "dream home", "won't last", "!"])
      expect(text).not.toContain(word);
  });
});
