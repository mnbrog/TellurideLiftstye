import { describe, expect, it } from "vitest";
import {
  homeSeedSchema,
  pagesSeedSchema,
  teamSeedSchema,
  tenantConfigSchema,
  areasSeedSchema,
} from "@realtor/config";
import jwConfig from "../../../tenants/jw-group/config.ts";
import jwAreas from "../../../tenants/jw-group/seed/areas.json";
import jwHome from "../../../tenants/jw-group/seed/home.json";
import jwPages from "../../../tenants/jw-group/seed/pages.json";
import jwTeam from "../../../tenants/jw-group/seed/team.json";
import { callName } from "@/lib/format";
import { agentNameKey, listingSource, listingsByAgent } from "@/lib/listings";
import { personJsonLd } from "@/lib/structured-data";
import { marketSnapshot } from "@/lib/market";
import { buildTenant, getMember, nearbyAreas } from "@/lib/tenant-model";

const tenant = buildTenant({
  config: tenantConfigSchema.parse(jwConfig),
  home: homeSeedSchema.parse(jwHome),
  team: teamSeedSchema.parse(jwTeam),
  areas: areasSeedSchema.parse(jwAreas),
  pages: pagesSeedSchema.parse(jwPages),
});

describe("market snapshot", () => {
  it("summarizes asking prices", () => {
    const listings = listingSource(tenant).all();
    const base = listings.find((l) => l.sqft)!;
    const s = marketSnapshot([
      { ...base, price: 1_000_000, sqft: 1000 },
      { ...base, price: 3_000_000, sqft: 1500 },
      { ...base, price: 2_000_000, sqft: 1000 },
    ]);
    expect(s).toEqual({
      count: 3,
      median: 2_000_000,
      low: 1_000_000,
      high: 3_000_000,
      medianPerSqft: 2000,
    });
  });

  it("handles an area with nothing for sale", () => {
    expect(marketSnapshot([])).toEqual({
      count: 0,
      median: null,
      low: null,
      high: null,
      medianPerSqft: null,
    });
  });
});

describe("areas", () => {
  it("lists the closest areas first", () => {
    const near = nearbyAreas(tenant, "telluride", 3).map((a) => a.slug);
    expect(near).toHaveLength(3);
    expect(near).not.toContain("telluride");
    expect(near).not.toContain("norwood");
  });

  it("has a guide with a hero photo for every JW Group area", () => {
    for (const a of tenant.areas ?? []) {
      expect(a.guide, a.slug).toBeTruthy();
      // check:realtor confirms each photo id exists in seed/photos.json.
      expect(a.guide?.hero, a.slug).toBeTruthy();
    }
  });
});

describe("page content", () => {
  it("parses the new page fields with defaults for tenants that don't use them", () => {
    const minimal = pagesSeedSchema.parse({
      about: { title: "A", lede: "B" },
      buying: { title: "A", lede: "B" },
      selling: { title: "A", lede: "B" },
      contact: { title: "A", lede: "B" },
    });
    expect(minimal.about.highlights).toEqual([]);
    expect(minimal.about.press).toEqual([]);
    expect(minimal.areas).toBeUndefined();
  });

  it("rejects a press link that isn't a URL, with a plain message", () => {
    const r = pagesSeedSchema.safeParse({
      ...jwPages,
      about: { ...jwPages.about, press: [{ outlet: "X", title: "Y", url: "forbes" }] },
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/full URL/);
  });

  it("rejects two FAQs with the same question, naming it", () => {
    const faq = [
      { question: "When is the best time to sell?", answer: "Spring." },
      { question: "When is the best time to sell? ", answer: "Summer." },
    ];
    const r = pagesSeedSchema.safeParse({ ...jwPages, selling: { ...jwPages.selling, faq } });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(
      /Two FAQ questions .* "When is the best time to sell\?/,
    );
  });

  it("gives JW Group values, press, relocation notes and marketing points", () => {
    expect(tenant.pages?.about.highlights.map((h) => h.title)).toEqual([
      "Communication",
      "Expertise",
      "Connection",
    ]);
    expect(tenant.pages?.about.press.length).toBeGreaterThan(0);
    expect(tenant.pages?.buying.sections.map((s) => s.heading)).toContain("Buying a second home");
    expect(tenant.pages?.selling.highlights.length).toBe(4);
  });
});

describe("team", () => {
  it("gives every member a unique slug that finds them", () => {
    const slugs = tenant.team.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const m of tenant.team) expect(getMember(tenant, m.slug)).toBe(m);
    expect(getMember(tenant, "nobody")).toBeUndefined();
  });

  it("uses a nickname as the call name when there is one", () => {
    expect(callName("Andrew “Drufur” Williamson")).toBe("Drufur");
    expect(callName('Andrew "Drufur" Williamson')).toBe("Drufur");
    expect(callName("Ben Jackson")).toBe("Ben");
  });

  it("matches MLS agent names with or without a nickname", () => {
    expect(agentNameKey("Andrew “Drufur” Williamson")).toBe("andrew williamson");
    expect(agentNameKey("ANDREW WILLIAMSON")).toBe("andrew williamson");
    expect(agentNameKey("José  O'Neil")).toBe("jose oneil");
  });

  it("finds a member's own listings and nothing for someone with none", () => {
    const source = listingSource(tenant);
    const sample = source.all()[0]!;
    expect(sample.listAgent).toBeTruthy();
    expect(listingsByAgent(tenant, sample.listAgent!).length).toBeGreaterThan(0);
    expect(listingsByAgent(tenant, "Ben Jackson")).toEqual([]);
  });

  it("describes a member as a Person with their license", () => {
    const ben = tenant.team[0]!;
    const ld = personJsonLd(ben, "https://example.com");
    expect(ld).toMatchObject({
      "@type": "Person",
      name: ben.name,
      url: `https://example.com/team/${ben.slug}`,
      hasCredential: { identifier: ben.license },
    });
  });
});
