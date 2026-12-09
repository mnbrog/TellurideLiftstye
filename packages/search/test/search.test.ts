import { describe, expect, it } from "vitest";
import type { Listing } from "@realtor/mls";
import sample from "../../../tenants/jw-group/sample/listings.json";
import {
  describeFilters,
  filterListings,
  formatPriceShort,
  parseQuery,
  sortListings,
} from "../src/index.ts";

// Ported from poc/test/search.test.js. Areas now carry slugs from tenant config.
const AREAS = [
  { slug: "telluride", name: "Telluride" },
  { slug: "mountain-village", name: "Mountain Village" },
  { slug: "mountain-village-core", name: "Mountain Village Core" },
  { slug: "lawson-hill", name: "Lawson Hill" },
];
const listings = sample.listings as Listing[];

describe("parseQuery (ported from the PoC)", () => {
  it("reads beds, area and a price cap from plain English", () => {
    const f = parseQuery("3 bed ski-in Mountain Village under $5M", AREAS);
    expect(f.minBeds).toBe(3);
    expect(f.area).toBe("mountain-village");
    expect(f.maxPrice).toBe(5_000_000);
    expect(f.keywords).toEqual(["ski"]);
  });

  it("reads price ranges and word numbers", () => {
    const f = parseQuery("four bedroom home between 2m and 4.5m", AREAS);
    expect(f).toMatchObject({
      minBeds: 4,
      propertyType: "Single Family",
      minPrice: 2_000_000,
      maxPrice: 4_500_000,
    });
  });

  it("prefers the longer area name", () => {
    expect(parseQuery("condo in mountain village core", AREAS).area).toBe("mountain-village-core");
    expect(parseQuery("condo in mountain village", AREAS).area).toBe("mountain-village");
  });

  it("land and sold", () => {
    expect(parseQuery("land under 2m", AREAS).propertyType).toBe("Land");
    expect(parseQuery("sold homes", AREAS).status).toBe("Closed");
  });

  it("describes what it understood, using area names", () => {
    expect(describeFilters({ minBeds: 3, area: "telluride", maxPrice: 5e6 }, AREAS)).toBe(
      "3+ beds · in Telluride · under $5M",
    );
  });
});

describe("filterListings and sortListings", () => {
  it("filters the sample listings", () => {
    const hits = filterListings(listings, parseQuery("ski-in condo Mountain Village Core", AREAS));
    expect(hits.length).toBeGreaterThanOrEqual(1);
    for (const l of hits)
      expect(l).toMatchObject({
        area: "mountain-village-core",
        propertyType: "Condo",
        status: "Active",
      });
  });

  it("shows only Active by default", () => {
    expect(filterListings(listings).every((l) => l.status === "Active")).toBe(true);
  });

  it("doesn't match keywords against a hidden address", () => {
    const hidden = listings.find((l) => !l.showAddress)!;
    const word = hidden.address.split(" ").at(-1)!.toLowerCase();
    expect(filterListings([hidden], { keywords: [word] })).toEqual([]);
  });

  it("sorts by price both ways", () => {
    const asc = sortListings(listings, "price-asc").map((l) => l.price);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect(sortListings(listings, "price-desc")[0]!.price).toBe(Math.max(...asc));
  });

  it("formats short prices for map pins", () => {
    expect(formatPriceShort(6_950_000)).toBe("$6.95M");
    expect(formatPriceShort(11_000_000)).toBe("$11M");
    expect(formatPriceShort(725_000)).toBe("$725K");
  });
});
