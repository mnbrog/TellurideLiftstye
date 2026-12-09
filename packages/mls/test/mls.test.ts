import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PUBLIC_LISTING_FIELDS,
  fuzzLocation,
  generateSampleListings,
  listingPath,
  listingSlug,
  listingTitle,
  samplePhotos,
  statusLabel,
  toPublicListing,
  toPublicListings,
  type Listing,
} from "../src/index.ts";

const options = {
  seed: "demo",
  areas: [
    { slug: "north", name: "North Mesa", center: [-107.8, 37.9] as const },
    { slug: "south", name: "South Fork" },
  ],
  fallbackCenter: [-107.9, 37.95] as const,
  city: "Sampletown",
  state: "CO",
  zip: "81000",
};

const listings = generateSampleListings(options);

describe("sample listings", () => {
  it("are the same on every run", () => {
    expect(generateSampleListings(options)).toEqual(listings);
    expect(generateSampleListings({ ...options, seed: "other" })).not.toEqual(listings);
  });

  it("cover every area, with unique ids and MLS numbers", () => {
    expect(new Set(listings.map((l) => l.areaSlug))).toEqual(new Set(["north", "south"]));
    expect(new Set(listings.map((l) => l.id)).size).toBe(listings.length);
    expect(new Set(listings.map((l) => l.mlsNumber)).size).toBe(listings.length);
  });

  it("are marked as samples and attributed to a sample office", () => {
    for (const l of listings) {
      expect(l.sample).toBe(true);
      expect(l.listOffice).toMatch(/sample/i);
    }
  });

  it("are never sold, since most MLSs restrict sold data", () => {
    expect(listings.some((l) => l.status === "Closed")).toBe(false);
  });

  it("sit near their area's center and stay within the price range", () => {
    const big = generateSampleListings({ ...options, perArea: [20, 20], priceRange: [1e6, 4e6] });
    for (const l of big.filter((x) => x.areaSlug === "north")) {
      expect(Math.abs((l.lat ?? 0) - 37.9)).toBeLessThan(0.02);
      expect(Math.abs((l.lng ?? 0) + 107.8)).toBeLessThan(0.02);
    }
    for (const l of big.filter((x) => x.propertyType === "Single Family")) {
      expect(l.price).toBeGreaterThanOrEqual(1e6 - 25_000);
      expect(l.price).toBeLessThanOrEqual(4e6 + 50_000);
    }
  });

  it("give homes photos, land none, and only use credited photos that exist", () => {
    const big = generateSampleListings({ ...options, perArea: [20, 20] });
    const dir = path.join(import.meta.dirname, "../../../apps/web/public/sample-listings");
    for (const l of big) {
      if (l.propertyType === "Land") expect(l.photos).toEqual([]);
      else expect(l.photos.length).toBeGreaterThanOrEqual(4);
      for (const p of l.photos) {
        expect(p.credit?.name).toBeTruthy();
        expect(p.alt).toBeTruthy();
        expect(existsSync(path.join(dir, path.basename(p.url)))).toBe(true);
      }
    }
  });

  it("have a credit, source and blur for every sample photo", () => {
    expect(samplePhotos.length).toBeGreaterThan(20);
    for (const p of samplePhotos) {
      expect(p.credit.url).toMatch(/^https:\/\/unsplash\.com\/@/);
      expect(p.source.url).toMatch(/^https:\/\/unsplash\.com\/photos\//);
      expect(p.blur).toMatch(/^data:image\/webp;base64,/);
    }
  });

  it("use calm copy without flagged words", () => {
    const flagged =
      /stunning|nestled|boasts|dream home|won't last|exclusive|famil|perfect for|master|!/i;
    for (const l of generateSampleListings({ ...options, perArea: [30, 30] })) {
      expect(l.remarks).not.toMatch(flagged);
    }
  });
});

describe("public listings", () => {
  const base = listings[0] as Listing;

  it("carry only allowlisted fields", () => {
    const leaky = { ...base, privateRemarks: "Lockbox 1234", showingInstructions: "Call owner" };
    const out = toPublicListing(leaky as Listing);
    expect(Object.keys(out ?? {}).sort()).toEqual([...PUBLIC_LISTING_FIELDS].sort());
  });

  it("drop listings the MLS says not to show", () => {
    const hidden = { ...base, display: { ...base.display, listing: false } };
    expect(toPublicListing(hidden)).toBeNull();
    expect(toPublicListings([hidden, base])).toHaveLength(1);
  });

  it("hide the address and fuzz the pin when the address may not be shown", () => {
    const l = { ...base, lat: 37.9, lng: -107.8, display: { ...base.display, address: false } };
    const out = toPublicListing(l)!;
    expect(out.address).toBeNull();
    expect(out.unit).toBeNull();
    expect(out.locationApproximate).toBe(true);
    const meters = Math.hypot(
      ((out.lat ?? 0) - 37.9) * 111_320,
      ((out.lng ?? 0) + 107.8) * 111_320 * Math.cos((37.9 * Math.PI) / 180),
    );
    expect(meters).toBeGreaterThan(150);
    expect(meters).toBeLessThan(450);
    expect(fuzzLocation(l.id, 37.9, -107.8)).toEqual([out.lat, out.lng]);
    expect(listingTitle(out)).toBe(l.subdivision);
  });
});

describe("listing paths and labels", () => {
  it("build readable, safe paths", () => {
    const l = {
      mlsNumber: "S40012",
      address: "120 Larkspur Ln",
      unit: "Unit 2B",
      subdivision: "North",
      city: "X",
    };
    expect(listingSlug(l)).toBe("120-larkspur-ln-unit-2b");
    expect(listingPath(l)).toBe("/homes/S40012/120-larkspur-ln-unit-2b");
    expect(listingTitle(l)).toBe("120 Larkspur Ln, Unit 2B");
    expect(listingSlug({ ...l, address: null, unit: null, subdivision: "Ski Ranches" })).toBe(
      "ski-ranches-x",
    );
  });

  it("label statuses", () => {
    expect(statusLabel("Active")).toBeNull();
    expect(statusLabel("Active Under Contract")).toBe("Under contract");
    expect(statusLabel("Pending")).toBe("Pending");
  });
});
