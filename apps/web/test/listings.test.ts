import { describe, expect, it } from "vitest";
import { PUBLIC_LISTING_FIELDS } from "@realtor/mls";
import { homeSeedSchema, teamSeedSchema, tenantConfigSchema } from "@realtor/config";
import jwConfig from "../../../tenants/jw-group/config.ts";
import jwHome from "../../../tenants/jw-group/seed/home.json";
import jwTeam from "../../../tenants/jw-group/seed/team.json";
import ourayConfig from "../../../tenants/ouray-demo/config.ts";
import { buildTenant } from "@/lib/tenant-model";
import { featuredListings, listingSource, listingsInArea, similarListings } from "@/lib/listings";

const jw = buildTenant({
  config: tenantConfigSchema.parse(jwConfig),
  home: homeSeedSchema.parse(jwHome),
  team: teamSeedSchema.parse(jwTeam),
});
const ouray = buildTenant({
  config: tenantConfigSchema.parse(ourayConfig),
  home: homeSeedSchema.parse(jwHome),
  team: teamSeedSchema.parse(jwTeam),
});

describe("listing source (sample mode)", () => {
  const source = listingSource(jw);

  it("serves sample listings for every configured area, using the tenant's price range", () => {
    expect(source.mode).toBe("sample");
    const slugs = new Set(source.all().map((l) => l.areaSlug));
    for (const area of jw.config.areas) expect(slugs).toContain(area.slug);
    const homes = source.all().filter((l) => l.propertyType === "Single Family");
    expect(Math.min(...homes.map((l) => l.price))).toBeGreaterThanOrEqual(1_350_000);
  });

  it("gives each tenant its own listings", () => {
    const ourayAreas = new Set(
      listingSource(ouray)
        .all()
        .map((l) => l.areaSlug),
    );
    expect(ourayAreas).toEqual(new Set(ouray.config.areas.map((a) => a.slug)));
    expect(listingSource(ouray).all()[0]?.city).toBe(ouray.config.region.city);
  });

  it("only exposes allowlisted fields", () => {
    for (const l of source.all()) {
      expect(
        Object.keys(l).every((k) => (PUBLIC_LISTING_FIELDS as readonly string[]).includes(k)),
      ).toBe(true);
    }
  });

  it("finds a listing by MLS number", () => {
    const first = source.all()[0]!;
    expect(source.get(first.mlsNumber)).toBe(first);
    expect(source.get("nope")).toBeUndefined();
  });

  it("reports a last-updated time", () => {
    expect(source.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("listing helpers", () => {
  it("puts listings with photos first in feature rows", () => {
    const rows = featuredListings(jw, 6);
    expect(rows).toHaveLength(6);
    expect(rows.every((l) => l.photos.length > 0)).toBe(true);
  });

  it("lists homes in one area", () => {
    const rows = listingsInArea(jw, "telluride", 4);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((l) => l.areaSlug === "telluride")).toBe(true);
  });

  it("finds similar listings, never the listing itself", () => {
    const l = listingSource(jw)
      .all()
      .find((x) => x.propertyType === "Condo")!;
    const similar = similarListings(jw, l, 3);
    expect(similar).toHaveLength(3);
    expect(similar.map((s) => s.id)).not.toContain(l.id);
    expect(similar[0]?.propertyType).toBe("Condo");
  });
});
