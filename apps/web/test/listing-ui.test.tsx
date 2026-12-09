import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it } from "vitest";
import { homeSeedSchema, teamSeedSchema, tenantConfigSchema } from "@realtor/config";
import { toPublicListing, type PublicListing } from "@realtor/mls";
import jwConfig from "../../../tenants/jw-group/config.ts";
import jwHome from "../../../tenants/jw-group/seed/home.json";
import jwTeam from "../../../tenants/jw-group/seed/team.json";
import { ListingCard } from "@/components/listing/listing-card";
import { consentHash, leadsDir, parseLead, storeLead } from "@/lib/leads";
import { daysOnMarket, formatAcres, formatUpdated, listingFactsLine } from "@/lib/listing-format";
import { listingSource } from "@/lib/listings";
import { estimateMortgage, monthlyPayment } from "@/lib/mortgage";
import {
  agentJsonLd,
  itemListJsonLd,
  residenceJsonLd,
  serializeJsonLd,
} from "@/lib/structured-data";
import { buildTenant } from "@/lib/tenant-model";

const tenant = buildTenant({
  config: tenantConfigSchema.parse(jwConfig),
  home: homeSeedSchema.parse(jwHome),
  team: teamSeedSchema.parse(jwTeam),
});
const all = listingSource(tenant).all();
const home = all.find((l) => l.propertyType === "Single Family" && l.address)!;
const hidden = all.find((l) => !l.address)!;
const origin = "https://example.com";

describe("JSON-LD", () => {
  it("can't be broken out of with MLS text", () => {
    const evil = { ...home, remarks: "</script><script>alert(1)</script> &  " };
    const out = serializeJsonLd(residenceJsonLd(evil, origin));
    expect(out).not.toContain("</script");
    expect(out).not.toContain("<");
    expect(out).not.toContain(" ");
    expect(JSON.parse(out).description).toBe(evil.remarks);
  });

  it("describes the realtor as a RealEstateAgent", () => {
    const data = agentJsonLd(tenant.config, origin, "/logo.png");
    expect(data["@type"]).toBe("RealEstateAgent");
    expect(data.telephone).toBe(tenant.config.contact.phone);
    expect(data.logo).toBe("https://example.com/logo.png");
    expect((data.areaServed as unknown[]).length).toBe(tenant.config.areas.length);
  });

  it("describes listings as residences, without hidden addresses", () => {
    const shown = residenceJsonLd(home, origin);
    expect(shown["@type"]).toBe("RealEstateListing");
    expect((shown.about as Record<string, unknown>)["@type"]).toBe("SingleFamilyResidence");
    expect(JSON.stringify(shown)).toContain(home.address!);
    const secret = residenceJsonLd(hidden, origin);
    expect(JSON.stringify(secret)).not.toContain("streetAddress");
    expect(JSON.stringify(secret)).not.toContain("GeoCoordinates");
  });

  it("lists search results", () => {
    const list = itemListJsonLd(all.slice(0, 3), origin);
    expect((list.itemListElement as unknown[]).length).toBe(3);
  });
});

describe("listing card", () => {
  it("always shows the IDX attribution and the sample badge", () => {
    const html = renderToStaticMarkup(<ListingCard listing={home} idx={tenant.config.idx} />);
    expect(html).toContain('data-testid="listing-attribution"');
    expect(html).toContain("Listing courtesy of");
    expect(html).toContain("Sample listing");
    expect(html).toContain(`href="/homes/${home.mlsNumber}/`);
  });

  it("shows the area, not an address, when the address is hidden", () => {
    const html = renderToStaticMarkup(<ListingCard listing={hidden} idx={tenant.config.idx} />);
    expect(html).toContain(hidden.subdivision);
  });

  it("follows the office and agent display settings", () => {
    const html = renderToStaticMarkup(
      <ListingCard listing={home} idx={{ ...tenant.config.idx, showListingAgent: false }} />,
    );
    expect(html).not.toContain("Sample Agent");
    expect(html).toContain("Sample Brokerage");
  });
});

describe("listing formatting", () => {
  it("writes facts lines for homes and land", () => {
    const l = { ...home, beds: 1, baths: 2, sqft: 1200, acres: 0.25 } as PublicListing;
    expect(listingFactsLine(l)).toBe("1 bed · 2 baths · 1,200 sq ft");
    const land = {
      ...home,
      propertyType: "Land",
      beds: null,
      baths: null,
      sqft: null,
      acres: 35.44,
    } as PublicListing;
    expect(listingFactsLine(land)).toBe("35.4 acres");
    expect(formatAcres(0.256)).toBe("0.26");
  });

  it("counts days on the market and formats the update time in the tenant's zone", () => {
    expect(daysOnMarket("2026-11-01", new Date("2026-11-11T12:00:00Z"))).toBe(10);
    expect(daysOnMarket(null)).toBeNull();
    expect(formatUpdated("2026-12-01T12:00:00Z", "America/Denver")).toBe(
      "Dec 1, 2026, 5:00 AM MST",
    );
  });
});

describe("mortgage estimate", () => {
  it("matches the standard amortization formula", () => {
    expect(monthlyPayment(400_000, 6, 30)).toBeCloseTo(2398.2, 1);
    expect(monthlyPayment(120_000, 0, 10)).toBe(1000);
    expect(monthlyPayment(0, 6, 30)).toBe(0);
  });

  it("adds tax, insurance and HOA dues", () => {
    const e = estimateMortgage({
      price: 1_000_000,
      downPaymentPct: 20,
      ratePct: 6,
      termYears: 30,
      taxAnnual: 6000,
      hoaMonthly: 500,
      insurancePct: 0.36,
    });
    expect(e.loan).toBe(800_000);
    expect(e.tax).toBe(500);
    expect(e.insurance).toBe(300);
    expect(e.total).toBeCloseTo(e.principalAndInterest + 1300, 5);
  });

  it("uses defaults from tenant config", () => {
    expect(tenant.config.mortgage).toEqual({
      ratePct: 6.5,
      downPaymentPct: 20,
      termYears: 30,
      insurancePct: 0.35,
    });
  });
});

describe("lead forms", () => {
  const form = (fields: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(fields)) f.set(k, v);
    return f;
  };
  const good = {
    kind: "listing",
    name: "Sam Rivera",
    email: "sam@example.com",
    consent: "yes",
    message: "Hi",
  };

  it("accepts a complete form", () => {
    expect(parseLead(form(good)).ok).toBe(true);
  });

  it("explains what is missing in plain words", () => {
    const r = parseLead(form({ ...good, email: "nope", consent: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.email).toBe("Please check your email address.");
      expect(r.errors.consent).toMatch(/agree to be contacted/);
    }
  });

  it("flags bots that fill the hidden field", () => {
    const r = parseLead(form({ ...good, company: "Spam LLC" }));
    expect(r.ok === false && r.bot).toBe(true);
  });

  let dir = "";
  afterAll(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
    delete process.env.LEADS_DIR;
  });

  it("stores leads locally with a hash of the consent wording", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "leads-"));
    process.env.LEADS_DIR = dir;
    expect(leadsDir()).toBe(dir);
    const parsed = parseLead(form(good));
    if (!parsed.ok) throw new Error("expected a valid lead");
    const stored = await storeLead(parsed.lead, {
      tenant: "jw-group",
      page: "/homes/S1/x",
      consentText: tenant.config.compliance.leadConsent,
    });
    const line = JSON.parse((await readFile(path.join(dir, "leads.jsonl"), "utf8")).trim());
    expect(line).toEqual(stored);
    expect(line.consentHash).toBe(consentHash(tenant.config.compliance.leadConsent));
    expect(line).not.toHaveProperty("consent");
  });
});

describe("public payloads", () => {
  it("never carry fields outside the allowlist, even via the card's data", () => {
    const leaky = { ...home, privateRemarks: "x" } as unknown as Parameters<
      typeof toPublicListing
    >[0];
    expect(toPublicListing(leaky)).not.toHaveProperty("privateRemarks");
  });
});
