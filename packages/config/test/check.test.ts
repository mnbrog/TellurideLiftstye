import { describe, expect, it } from "vitest";
import template from "../../../tenants/_template/config.ts";
import { checkTenantConfig } from "../src/check.ts";
import { contrastRatio } from "../src/contrast.ts";
import { mlsCredentialState } from "../src/env.ts";

const valid = { ...structuredClone(template), slug: "acme" };

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
});

describe("checkTenantConfig", () => {
  it("accepts the template config", () => {
    const r = checkTenantConfig(valid, { folderSlug: "acme" });
    expect(r.errors).toEqual([]);
    expect(r.config?.name).toBe("Your Realty");
  });

  it("explains missing fields in plain words", () => {
    const broken = structuredClone(valid) as Record<string, unknown>;
    (broken.contact as { phone: string }).phone = "";
    (broken.idx as { disclaimer: string }).disclaimer = " ";
    const r = checkTenantConfig(broken, { folderSlug: "acme" });
    expect(r.errors).toContain("Add a phone number (contact.phone)");
    expect(r.errors).toContain("The IDX disclaimer is empty (idx.disclaimer)");
  });

  it("flags a slug that doesn't match its folder", () => {
    const r = checkTenantConfig(valid, { folderSlug: "other" });
    expect(r.errors.join()).toMatch(/folder is "other"/);
  });

  it("flags low-contrast colors", () => {
    const pale = structuredClone(valid);
    pale.theme.colors.accent = "#897451"; // brand bronze on light paper: 3.8:1
    pale.theme.colors.paper = "#eeede9";
    const r = checkTenantConfig(pale, { folderSlug: "acme" });
    expect(r.errors.some((e) => e.startsWith("Links and buttons (accent)"))).toBe(true);
  });

  it("checks the colors the theme derives for secondary text and dark bands", () => {
    const murky = structuredClone(valid);
    murky.theme.colors.ink = "#6b6b6b"; // 5.3:1 on white, but white at 75% on it is 4.0:1
    murky.theme.colors.paper = "#ffffff";
    murky.theme.colors.accent = "#6b6b6b";
    const r = checkTenantConfig(murky, { folderSlug: "acme" });
    expect(r.errors.some((e) => e.startsWith("Small text on dark bands"))).toBe(true);
    expect(r.errors.some((e) => e.startsWith("Labels on dark bands"))).toBe(true);
  });

  it("only accepts logo paths inside the tenant's assets folder", () => {
    const withLogo = (src: string) =>
      checkTenantConfig({ ...valid, logo: { src, alt: "Acme" } }, { folderSlug: "acme" });
    expect(withLogo("assets/logo.png").errors).toEqual([]);
    expect(withLogo("assets/brand/logo-dark.svg").errors).toEqual([]);
    for (const bad of [
      "../secret.png",
      "assets/../../x.png",
      "https://x.com/l.png",
      "assets/logo.gif",
    ]) {
      expect(withLogo(bad).errors.join()).toMatch(/assets\/ folder/);
    }
  });

  it("rejects font lists that could break out of CSS", () => {
    const bad = structuredClone(valid) as { theme: { fonts: Record<string, string> } };
    bad.theme.fonts.heading = "Inter; background: url(x)";
    expect(checkTenantConfig(bad, { folderSlug: "acme" }).errors.length).toBeGreaterThan(0);
  });

  it("flags template placeholders left in place", () => {
    const r = checkTenantConfig({ ...valid, name: "{{name}}" }, { folderSlug: "acme" });
    expect(r.errors[0]).toMatch(/placeholders/);
  });

  it("lists what's left before launch without failing", () => {
    const r = checkTenantConfig(valid, { folderSlug: "acme", env: {} });
    expect(r.errors).toEqual([]);
    expect(r.beforeLaunch.join("\n")).toMatch(/sample data/);
    expect(r.beforeLaunch.join("\n")).toMatch(/domain/);
  });

  it("fails on half-set MLS credentials", () => {
    const r = checkTenantConfig(valid, {
      folderSlug: "acme",
      env: { YOUR_REALTY_RESO_BASE_URL: "https://x" },
    });
    expect(r.errors.join()).toMatch(/half set/);
  });
});

describe("mlsCredentialState", () => {
  it("is sample with nothing set, token or oauth when complete", () => {
    expect(mlsCredentialState("A", {}).state).toBe("sample");
    expect(mlsCredentialState("A", { A_RESO_BASE_URL: "u", A_RESO_ACCESS_TOKEN: "t" }).state).toBe(
      "token",
    );
    expect(
      mlsCredentialState("A", {
        A_RESO_BASE_URL: "u",
        A_RESO_TOKEN_URL: "t",
        A_RESO_CLIENT_ID: "i",
        A_RESO_CLIENT_SECRET: "s",
      }).state,
    ).toBe("oauth");
    expect(mlsCredentialState("A", { A_RESO_CLIENT_ID: "i" })).toEqual({
      state: "incomplete",
      missing: ["A_RESO_BASE_URL", "A_RESO_TOKEN_URL", "A_RESO_CLIENT_SECRET"],
    });
  });
});
