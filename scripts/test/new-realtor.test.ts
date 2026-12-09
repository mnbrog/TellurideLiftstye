import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { homeSeedSchema, teamSeedSchema, tenantConfigSchema } from "@realtor/config";
import { HomePage } from "@/components/home-page";
import { buildTenant } from "@/lib/tenant-model";
import { SiteFooter } from "@/components/site-footer";
import {
  checkRealtor,
  createRealtor,
  listInWords,
  listTenantSlugs,
  loadTenantConfig,
  renderConfigFile,
  slugify,
} from "../lib/realtor.ts";
import { renderRegistry } from "../build-tenant-registry.ts";

let tenantsDir: string;

beforeAll(async () => {
  tenantsDir = await mkdtemp(path.join(tmpdir(), "realtor-test-"));
});
afterAll(async () => {
  await rm(tenantsDir, { recursive: true, force: true });
});

describe("pnpm new-realtor, non-interactive", () => {
  it("creates a realtor that passes check:realtor and renders its home page", async () => {
    const envExamplePath = path.join(tenantsDir, ".env.example");
    const { slug, dir } = await createRealtor(
      {
        name: "Silverton Peak Homes",
        city: "Silverton",
        areas: ["Silverton", "Ophir"],
        theme: "modern",
        phone: "(970) 555-0142",
      },
      { tenantsDir, envExamplePath },
    );
    expect(slug).toBe("silverton-peak-homes");

    const check = await checkRealtor(slug, { tenantsDir, env: {} });
    expect(check.errors).toEqual([]);
    expect(check.beforeLaunch.join("\n")).toMatch(/SILVERTON_PEAK_HOMES_RESO_BASE_URL/);

    const env = await readFile(envExamplePath, "utf8");
    expect(env).toContain("SILVERTON_PEAK_HOMES_RESO_BASE_URL=");

    const config = tenantConfigSchema.parse(await loadTenantConfig(dir));
    const home = homeSeedSchema.parse(
      JSON.parse(await readFile(path.join(dir, "seed/home.json"), "utf8")),
    );
    const team = teamSeedSchema.parse(
      JSON.parse(await readFile(path.join(dir, "seed/team.json"), "utf8")),
    );
    expect(config.compliance.leadConsent).toContain("Silverton Peak Homes");
    expect(home.hero.subheading).toContain("Silverton and Ophir");

    const html = renderToStaticMarkup(
      createElement("div", null, [
        createElement(HomePage, { key: "h", tenant: buildTenant({ config, home, team }) }),
        createElement(SiteFooter, { key: "f", config, year: 2026 }),
      ]),
    );
    expect(html).toContain("Homes for sale in Silverton");
    expect(html).toContain('data-hero="split"');
    expect(html).toContain(config.idx.disclaimer);
  });

  it("refuses to overwrite an existing realtor", async () => {
    await createRealtor({ name: "Twice Realty" }, { tenantsDir });
    await expect(createRealtor({ name: "Twice Realty" }, { tenantsDir })).rejects.toThrow(
      /already exists/,
    );
  });

  it("escapes answers that land in JSON seed files", async () => {
    const { dir } = await createRealtor(
      { name: 'Quote "Q" Realty', slug: "quote-q" },
      { tenantsDir },
    );
    const home = JSON.parse(await readFile(path.join(dir, "seed/home.json"), "utf8"));
    expect(home.intro).toContain('Quote "Q" Realty');
  });

  it("flags a logo path that points at a missing file", async () => {
    const { slug, dir, config } = await createRealtor(
      { name: "Logo Test Realty", city: "Silverton" },
      { tenantsDir },
    );
    const withLogo = { ...config, logo: { src: "assets/logo.png", alt: "Logo Test Realty" } };
    await writeFile(path.join(dir, "config.ts"), await renderConfigFile(withLogo));
    const missing = await checkRealtor(slug, { tenantsDir, env: {} });
    expect(missing.errors.join()).toMatch(/assets\/logo\.png isn't in tenants\/logo-test-realty/);

    await writeFile(path.join(dir, "assets/logo.png"), "png");
    expect((await checkRealtor(slug, { tenantsDir, env: {} })).errors).toEqual([]);
  });

  it("flags seed content that points at photos or areas that don't exist", async () => {
    const { slug, dir } = await createRealtor(
      { name: "Seed Check Realty", city: "Lake City" },
      { tenantsDir },
    );
    await writeFile(
      path.join(dir, "seed/areas.json"),
      JSON.stringify([{ slug: "nowhere", hero: "missing-photo" }]),
    );
    const r = await checkRealtor(slug, { tenantsDir, env: {} });
    expect(r.errors.join("\n")).toMatch(/guide for "nowhere", which isn't an area/);
    expect(r.errors.join("\n")).toMatch(/uses the photo "missing-photo"/);
  });

  it("rejects a bad map center", async () => {
    await expect(
      createRealtor({ name: "Nowhere", center: [Number.NaN, 1] }, { tenantsDir }),
    ).rejects.toThrow(/map center/);
  });
});

describe("every tenant in the repo", () => {
  it("passes check:realtor", async () => {
    const slugs = await listTenantSlugs();
    expect(slugs).toEqual(expect.arrayContaining(["jw-group", "ouray-demo"]));
    expect(slugs).not.toContain("_template");
    for (const slug of slugs) {
      const r = await checkRealtor(slug, { env: {} });
      expect(r.errors, slug).toEqual([]);
    }
  });
});

describe("helpers", () => {
  it("slugify and listInWords", () => {
    expect(slugify("Peaks & Valleys Realty, Inc.")).toBe("peaks-and-valleys-realty-inc");
    expect(slugify("Ñandú Casas")).toBe("nandu-casas");
    expect(listInWords(["A"])).toBe("A");
    expect(listInWords(["A", "B", "C"])).toBe("A, B and C");
  });

  it("renderRegistry imports each tenant's config, seeds, logos and photos", () => {
    const out = renderRegistry([
      { slug: "a" },
      {
        slug: "b",
        logo: {
          src: "assets/logo.png",
          onDark: "assets/logo-white.png",
          lockup: "assets/full.png",
        },
        photos: [{ id: "town", file: "assets/photos/town.jpg" }],
      },
    ]);
    expect(out).toContain('import config1 from "../../../../tenants/b/config.ts";');
    expect(out).toContain('import areas1 from "../../../../tenants/b/seed/areas.json";');
    expect(out).toContain('import logo1 from "../../../../tenants/b/assets/logo.png";');
    expect(out).toContain('import logoOnDark1 from "../../../../tenants/b/assets/logo-white.png";');
    expect(out).toContain('import logoLockup1 from "../../../../tenants/b/assets/full.png";');
    expect(out).toContain('import photo1_0 from "../../../../tenants/b/assets/photos/town.jpg";');
    expect(out).not.toContain("logo0");
    expect(out).toContain("images: { photos: {  } } },");
    expect(out).toContain(
      'images: { logo: logo1, logoOnDark: logoOnDark1, logoLockup: logoLockup1, photos: { "town": photo1_0 } } },',
    );
  });
});
