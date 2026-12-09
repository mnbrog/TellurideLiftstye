import { generateSampleListings, type Listing } from "@realtor/mls";
import { describe, expect, it } from "vitest";
import {
  boundsOf,
  describeFilters,
  filterListings,
  filtersFromParams,
  filtersToParams,
  inBounds,
  parseQuery,
  searchListings,
  sortFromParams,
  sortListings,
} from "../src/index.ts";

const NAMES = ["Telluride", "Mountain Village", "Ski Ranches", "Lawson Hill"];
const AREAS = [
  { slug: "telluride", name: "Telluride", center: [-107.812, 37.9375] as const },
  { slug: "mountain-village", name: "Mountain Village", center: [-107.846, 37.9367] as const },
  { slug: "mountain-village-core", name: "Mountain Village Core" },
  { slug: "lawson-hill", name: "Lawson Hill", center: [-107.871, 37.947] as const },
];

const listings = generateSampleListings({
  seed: "test",
  areas: AREAS,
  fallbackCenter: [-107.85, 37.94],
  city: "Telluride",
  state: "CO",
  zip: "81435",
  perArea: [8, 10],
});

describe("parseQuery (ported from the proof of concept)", () => {
  it("reads beds, area and a price cap from plain English", () => {
    const f = parseQuery("3 bed ski-in Mountain Village under $5M", NAMES);
    expect(f.minBeds).toBe(3);
    expect(f.area).toBe("Mountain Village");
    expect(f.maxPrice).toBe(5_000_000);
    expect(f.keywords).toEqual(["ski"]);
  });

  it("reads price ranges and word numbers", () => {
    const f = parseQuery("four bedroom home between 2m and 4.5m", NAMES);
    expect(f.minBeds).toBe(4);
    expect(f.propertyType).toBe("Single Family");
    expect(f.minPrice).toBe(2_000_000);
    expect(f.maxPrice).toBe(4_500_000);
  });

  it("prefers the longer area name and returns its slug", () => {
    expect(parseQuery("condo in mountain village", ["Telluride", "Mountain Village"]).area).toBe(
      "Mountain Village",
    );
    expect(parseQuery("condo in mountain village core", AREAS).area).toBe("mountain-village-core");
  });

  it("reads land, pending and sold", () => {
    expect(parseQuery("land under 2m", NAMES).propertyType).toBe("Land");
    expect(parseQuery("under contract homes", NAMES).status).toBe("pending");
    expect(parseQuery("sold homes", NAMES).status).toBe("sold");
  });

  it("reads a dash range only when it is clearly money", () => {
    expect(parseQuery("$2-4m", NAMES)).toMatchObject({ minPrice: 2_000_000, maxPrice: 4_000_000 });
    expect(parseQuery("2-4 bed", NAMES).minPrice).toBeUndefined();
  });
});

describe("describeFilters", () => {
  it("describes what it understood", () => {
    expect(describeFilters({ minBeds: 3, area: "Telluride", maxPrice: 5e6 })).toBe(
      "3+ beds · in Telluride · under $5M",
    );
  });

  it("uses area names and short prices", () => {
    const name = (slug: string) => AREAS.find((a) => a.slug === slug)?.name;
    expect(
      describeFilters(
        { propertyType: "Condo", area: "lawson-hill", minPrice: 850_000, maxPrice: 3_250_000 },
        name,
      ),
    ).toBe("Condos · in Lawson Hill · $850K–$3.25M");
  });
});

describe("filterListings", () => {
  it("filters by area slug, type and status", () => {
    const hits = filterListings(listings, parseQuery("condo mountain village", AREAS));
    expect(hits.length).toBeGreaterThan(0);
    for (const l of hits) {
      expect(l.areaSlug).toBe("mountain-village");
      expect(l.propertyType).toBe("Condo");
      expect(["Active", "Active Under Contract"]).toContain(l.status);
    }
  });

  it("never returns sold listings unless the MLS allows sold data", () => {
    const sold: Listing = { ...(listings[0] as Listing), status: "Closed" };
    const all = [...listings, sold];
    expect(filterListings(all, { status: "sold" })).not.toContain(sold);
    expect(filterListings(all, { status: "any" })).not.toContain(sold);
    expect(filterListings(all, { status: "sold" }, { soldAllowed: true })).toEqual([sold]);
  });

  it("applies price, beds and bounds", () => {
    const b = [-107.83, 37.92, -107.79, 37.95] as const;
    const hits = filterListings(listings, { minPrice: 1e6, minBeds: 2, bounds: b, status: "any" });
    for (const l of hits) {
      expect(l.price).toBeGreaterThanOrEqual(1e6);
      expect(l.beds ?? 0).toBeGreaterThanOrEqual(2);
      expect(inBounds(l.lat, l.lng, b)).toBe(true);
    }
  });

  it("handles bounds across the antimeridian", () => {
    expect(inBounds(0, 179.5, [179, -1, -179, 1])).toBe(true);
    expect(inBounds(0, -179.5, [179, -1, -179, 1])).toBe(true);
    expect(inBounds(0, 0, [179, -1, -179, 1])).toBe(false);
    expect(inBounds(null, 0, [-1, -1, 1, 1])).toBe(false);
  });
});

describe("sorting and paging", () => {
  it("sorts by price both ways and by size", () => {
    const up = sortListings(listings, "price-asc").map((l) => l.price);
    expect(up).toEqual([...up].sort((a, b) => a - b));
    const down = sortListings(listings, "price-desc").map((l) => l.price);
    expect(down).toEqual([...down].sort((a, b) => b - a));
    const big = sortListings(listings, "size-desc");
    expect((big[0]?.sqft ?? 0) >= (big[1]?.sqft ?? 0)).toBe(true);
  });

  it("pages results and clamps the page number", () => {
    const r = searchListings(listings, { status: "any" }, "newest", { perPage: 5, page: 99 });
    expect(r.total).toBe(filterListings(listings, { status: "any" }).length);
    expect(r.page).toBe(r.pageCount);
    expect(r.listings.length).toBeLessThanOrEqual(5);
  });

  it("finds the bounds of a set of listings", () => {
    const b = boundsOf(listings);
    expect(b).not.toBeNull();
    for (const l of listings) expect(inBounds(l.lat, l.lng, b!)).toBe(true);
    expect(boundsOf([{ lat: null, lng: null }])).toBeNull();
  });
});

describe("shareable URLs", () => {
  it("round-trips every filter through the URL", () => {
    const f = {
      area: "lawson-hill",
      propertyType: "Condo" as const,
      minPrice: 900_000,
      maxPrice: 2_500_000,
      minBeds: 2,
      minBaths: 2,
      status: "pending" as const,
      bounds: [-107.9, 37.9, -107.8, 37.96] as const,
    };
    const params = filtersToParams(f, "price-asc", AREAS);
    expect(params.toString()).toBe(
      "area=lawson-hill&type=condo&min=900000&max=2500000&beds=2&baths=2&status=pending&bounds=-107.9000%2C37.9000%2C-107.8000%2C37.9600&sort=price-asc",
    );
    expect(filtersFromParams(params, AREAS)).toEqual(f);
    expect(sortFromParams(params)).toBe("price-asc");
  });

  it("keeps free text in q and does not repeat what it says", () => {
    const f = filtersFromParams({ q: "3 bed condo in Lawson Hill" }, AREAS);
    expect(f).toMatchObject({ minBeds: 3, propertyType: "Condo", area: "lawson-hill" });
    expect(filtersToParams(f, "newest", AREAS).toString()).toBe("q=3+bed+condo+in+Lawson+Hill");
  });

  it("lets explicit params win over q", () => {
    const f = filtersFromParams(new URLSearchParams("q=condo+under+2m&max=3000000"), AREAS);
    expect(f.maxPrice).toBe(3_000_000);
    expect(filtersToParams(f, "newest", AREAS).get("max")).toBe("3000000");
  });

  it("filters and shares a minimum lot size", () => {
    const f = filtersFromParams({ acres: "2.5" }, AREAS);
    expect(f.minAcres).toBe(2.5);
    expect(filtersToParams(f).toString()).toBe("acres=2.5");
    for (const l of filterListings(listings, { ...f, status: "any" })) {
      expect(l.acres ?? 0).toBeGreaterThanOrEqual(2.5);
    }
    expect(describeFilters(f)).toBe("2.5+ acres");
  });

  it("ignores junk values", () => {
    const f = filtersFromParams(
      { area: "nowhere", min: "-5", beds: "lots", type: "castle", status: "x", bounds: "1,2,3" },
      AREAS,
    );
    expect(f).toEqual({});
    expect(sortFromParams({ sort: "random" })).toBe("newest");
    expect(filtersFromParams({ bounds: "-107,38,-108,37" }).bounds).toBeUndefined();
  });
});
