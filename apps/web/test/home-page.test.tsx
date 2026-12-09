import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { homeSeedSchema, teamSeedSchema, tenantConfigSchema } from "@realtor/config";
import jwConfig from "../../../tenants/jw-group/config.ts";
import jwHome from "../../../tenants/jw-group/seed/home.json";
import jwTeam from "../../../tenants/jw-group/seed/team.json";
import { HomePage } from "@/components/home-page";
import { SiteFooter } from "@/components/site-footer";
import { telHref } from "@/lib/format";

const tenant = {
  config: tenantConfigSchema.parse(jwConfig),
  home: homeSeedSchema.parse(jwHome),
  team: teamSeedSchema.parse(jwTeam),
};

describe("site shell", () => {
  it("renders JW Group's home page from config and seed", () => {
    const html = renderToStaticMarkup(<HomePage tenant={tenant} />);
    expect(html).toContain("Telluride real estate");
    expect(html).toContain("Mountain Village Core");
    expect(html).toContain("Ben Jackson");
    expect(html).toContain('data-hero="full-bleed"');
  });

  it("the footer always carries the IDX disclaimer and fair-housing statement", () => {
    const html = renderToStaticMarkup(<SiteFooter config={tenant.config} year={2026} />);
    expect(html).toContain('data-testid="idx-disclaimer"');
    expect(html).toContain("deemed reliable but not guaranteed");
    expect(html).toContain("Fair Housing Act");
    expect(html).toContain("232 W Colorado Ave");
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

  it("builds tel: links from display numbers", () => {
    expect(telHref("(970) 708-1495")).toBe("tel:+19707081495");
    expect(telHref("+44 20 7946 0000")).toBe("tel:+442079460000");
  });
});
