import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { homeSeedSchema, teamSeedSchema, tenantConfigSchema } from "@realtor/config";
import jwConfig from "../../../tenants/jw-group/config.ts";
import jwHome from "../../../tenants/jw-group/seed/home.json";
import jwTeam from "../../../tenants/jw-group/seed/team.json";
import { HomePage } from "@/components/home-page";
import { buildTenant } from "@/lib/tenant-model";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { compactPrice, fullPrice, initials, slugify, telHref } from "@/lib/format";

const tenant = buildTenant({
  config: tenantConfigSchema.parse(jwConfig),
  home: homeSeedSchema.parse(jwHome),
  team: teamSeedSchema.parse(jwTeam),
});

describe("site shell", () => {
  it("renders JW Group's home page from config and seed", () => {
    const html = renderToStaticMarkup(<HomePage tenant={tenant} />);
    expect(html).toContain("Telluride real estate");
    expect(html).toContain("Mountain Village Core");
    expect(html).toContain("Ben Jackson");
    expect(html).toContain('data-hero="full-bleed"');
  });

  it("renders the proof, services, testimonials and contact sections from seed", () => {
    const html = renderToStaticMarkup(<HomePage tenant={tenant} />);
    expect(html).toContain("$282M");
    expect(html).toContain("Forbes Global Properties");
    expect(html).toContain("How we work");
    expect(html).toContain("What clients say");
    expect(html).toContain("Lee &amp; Molly");
    expect(html).toContain('id="areas"');
    expect(html).toContain('id="team"');
    expect(html).toContain('id="contact"');
    expect(html).toContain("License FA040006150");
    // The ridgeline art is decorative, so it is hidden from screen readers.
    expect(html).toMatch(/<svg aria-hidden="true"[^>]*viewBox="0 0 1440 400"/);
  });

  it("leaves out sections whose content is empty", () => {
    const bare = {
      ...tenant,
      home: homeSeedSchema.parse({ hero: { heading: "Homes" } }),
      team: [],
    };
    const html = renderToStaticMarkup(<HomePage tenant={bare} />);
    expect(html).not.toContain("How we work");
    expect(html).not.toContain("What clients say");
    expect(html).not.toContain('id="team"');
    expect(html).not.toContain("At a glance");
    expect(html).toContain('id="contact"');
  });

  it("uses the split hero for the modern preset", () => {
    const modern = {
      ...tenant,
      config: { ...tenant.config, theme: { ...tenant.config.theme, preset: "modern" as const } },
    };
    const html = renderToStaticMarkup(<HomePage tenant={modern} />);
    expect(html).toContain('data-hero="split"');
  });

  it("the footer always carries the IDX disclaimer and fair-housing statement", () => {
    const html = renderToStaticMarkup(<SiteFooter config={tenant.config} year={2026} />);
    expect(html).toContain('data-testid="idx-disclaimer"');
    expect(html).toContain("deemed reliable but not guaranteed");
    expect(html).toContain("Fair Housing Act");
    expect(html).toContain("232 W Colorado Ave");
  });

  it("shows the logos when the tenant has them, and the name when it doesn't", () => {
    const images = {
      logo: { src: "/_next/static/media/logo.123.png", width: 274, height: 80 },
      logoOnDark: { src: "/_next/static/media/lockup.456.png", width: 960, height: 138 },
    };
    const header = renderToStaticMarkup(<SiteHeader config={tenant.config} images={images} />);
    expect(header).toMatch(
      /<img[^>]*alt="JW Group"[^>]*src="\/_next\/static\/media\/logo\.123\.png"/,
    );
    expect(header).toContain('width="274"');
    const footer = renderToStaticMarkup(
      <SiteFooter config={tenant.config} year={2026} images={images} />,
    );
    expect(footer).toContain('alt="JW Group, Telluride Properties and Forbes Global Properties"');

    const lockup = { src: "/_next/static/media/lockup-ink.789.png", width: 960, height: 138 };
    const home = renderToStaticMarkup(
      <HomePage tenant={{ ...tenant, images: { ...images, logoLockup: lockup } }} />,
    );
    expect(home).toContain("lockup-ink.789.png");
    expect(home).toContain('alt="JW Group with Telluride Properties');
    // The lockup replaces the credentials line rather than repeating it.
    expect(home).not.toContain("An exclusive affiliate of Forbes Global Properties</li>");
    expect(renderToStaticMarkup(<HomePage tenant={tenant} />)).toContain(
      "An exclusive affiliate of Forbes Global Properties</li>",
    );

    const plain = renderToStaticMarkup(<SiteHeader config={tenant.config} />);
    expect(plain).not.toContain("<img");
    expect(plain).toContain(">JW Group</a>");
  });

  it("escapes tenant text instead of injecting it as HTML", () => {
    const evil = {
      ...tenant,
      home: { ...tenant.home, hero: { heading: "<script>alert(1)</script>", subheading: "" } },
    };
    const html = renderToStaticMarkup(<HomePage tenant={evil} />);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("makes monograms from names, skipping quoted nicknames", () => {
    expect(initials('Andrew "Drufur" Williamson')).toBe("AW");
    expect(initials("Andrew “Drufur” Williamson")).toBe("AW");
    expect(initials("Ben Jackson")).toBe("BJ");
    expect(initials("Cher")).toBe("C");
    expect(initials("")).toBe("");
  });

  it("builds tel: links from display numbers", () => {
    expect(telHref("(970) 708-1495")).toBe("tel:+19707081495");
    expect(telHref("+44 20 7946 0000")).toBe("tel:+442079460000");
  });

  it("formats prices and slugs", () => {
    expect(compactPrice(3250000)).toBe("$3.25M");
    expect(compactPrice(12900000)).toBe("$12.9M");
    expect(compactPrice(4000000)).toBe("$4M");
    expect(compactPrice(850000)).toBe("$850K");
    expect(fullPrice(3250000)).toBe("$3,250,000");
    expect(slugify("Andrew “Drufur” Williamson")).toBe("andrew-drufur-williamson");
  });
});
