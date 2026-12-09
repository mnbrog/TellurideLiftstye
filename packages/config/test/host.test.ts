import { describe, expect, it } from "vitest";
import {
  normalizeHost,
  parseTenantDomains,
  parseWildcardDomains,
  resolveTenant,
  tenantSwitchingAllowed,
} from "../src/host.ts";

const tenants = [
  { slug: "jw-group", domains: ["telluridelifestyle.com"] },
  { slug: "ouray-demo", domains: [] },
];

describe("normalizeHost", () => {
  it("lower-cases and strips port, www and a trailing dot", () => {
    expect(normalizeHost("WWW.TellurideLifestyle.com:443")).toBe("telluridelifestyle.com");
    expect(normalizeHost("example.com.")).toBe("example.com");
    expect(normalizeHost("[::1]:3000")).toBe("[::1]");
    expect(normalizeHost(undefined)).toBe("");
  });
});

describe("parseTenantDomains", () => {
  it("reads host=slug pairs and skips junk", () => {
    const map = parseTenantDomains(" a.com = one ,, bad, www.B.com=two ");
    expect([...map]).toEqual([
      ["a.com", "one"],
      ["b.com", "two"],
    ]);
  });
});

describe("resolveTenant", () => {
  it("standalone mode always serves TENANT_DEFAULT, whatever the host", () => {
    const r = resolveTenant({
      host: "jw-group.localhost",
      env: { TENANT_DEFAULT: "ouray-demo" },
      tenants,
    });
    expect(r).toEqual({ slug: "ouray-demo", mode: "standalone", via: "default" });
  });

  it("standalone mode with an unknown TENANT_DEFAULT says so", () => {
    const r = resolveTenant({ host: "x", env: { TENANT_DEFAULT: "nope" }, tenants });
    expect(r.slug).toBeNull();
    expect(r.mode).toBe("standalone");
  });

  it("maps configured domains, with or without www", () => {
    for (const host of ["telluridelifestyle.com", "www.telluridelifestyle.com:443"]) {
      expect(resolveTenant({ host, env: {}, tenants }).slug).toBe("jw-group");
    }
  });

  it("TENANT_DOMAINS adds mappings", () => {
    const r = resolveTenant({
      host: "preview.example.com",
      env: { TENANT_DOMAINS: "preview.example.com=ouray-demo" },
      tenants,
    });
    expect(r).toMatchObject({ slug: "ouray-demo", via: "domain" });
  });

  it("TENANT_DOMAINS can't point at a tenant that doesn't exist", () => {
    const r = resolveTenant({ host: "x.com", env: { TENANT_DOMAINS: "x.com=ghost" }, tenants });
    expect(r.slug).toBeNull();
  });

  it("serves <slug>.localhost for local work", () => {
    expect(resolveTenant({ host: "ouray-demo.localhost:3000", env: {}, tenants }).slug).toBe(
      "ouray-demo",
    );
    expect(resolveTenant({ host: "ghost.localhost:3000", env: {}, tenants }).slug).toBeNull();
  });

  it("?tenant= switches tenants outside production only", () => {
    const base = { host: "localhost:3000", searchTenant: "jw-group", tenants };
    expect(resolveTenant({ ...base, env: { NODE_ENV: "development" } }).slug).toBe("jw-group");
    expect(resolveTenant({ ...base, env: { NODE_ENV: "production" } }).slug).toBeNull();
  });

  it("unknown hosts resolve to no tenant", () => {
    const r = resolveTenant({ host: "evil.example", env: {}, tenants });
    expect(r.slug).toBeNull();
  });

  it("remembers a ?tenant= pick in a dev cookie, after every host match", () => {
    const base = { tenants, env: {} };
    expect(
      resolveTenant({ ...base, host: "localhost:3000", cookieTenant: "jw-group" }),
    ).toMatchObject({
      slug: "jw-group",
      via: "cookie",
    });
    // An explicit host still wins over the cookie.
    expect(
      resolveTenant({ ...base, host: "ouray-demo.localhost", cookieTenant: "jw-group" }),
    ).toMatchObject({ slug: "ouray-demo", via: "localhost" });
    // Never in production.
    expect(
      resolveTenant({
        tenants,
        env: { NODE_ENV: "production" },
        host: "localhost",
        cookieTenant: "jw-group",
      }).slug,
    ).toBeNull();
  });
  it("TENANT_WILDCARD_DOMAINS serves <slug>.<base>, one label deep, known slugs only", () => {
    const env = {
      TENANT_WILDCARD_DOMAINS: "*.sites.example.com, other.dev",
      NODE_ENV: "production",
    };
    expect(resolveTenant({ host: "jw-group.sites.example.com", env, tenants })).toMatchObject({
      slug: "jw-group",
      via: "wildcard",
    });
    expect(resolveTenant({ host: "ouray-demo.other.dev:443", env, tenants }).slug).toBe(
      "ouray-demo",
    );
    expect(resolveTenant({ host: "ghost.sites.example.com", env, tenants }).slug).toBeNull();
    expect(resolveTenant({ host: "a.jw-group.sites.example.com", env, tenants }).slug).toBeNull();
    expect(resolveTenant({ host: "sites.example.com", env, tenants }).slug).toBeNull();
    expect(resolveTenant({ host: "jw-group.example.com", env, tenants }).slug).toBeNull();
  });

  it("?tenant= and the remembered cookie work on Vercel previews, not production", () => {
    const base = { host: "realtor-sites-git-x.vercel.app", searchTenant: "ouray-demo", tenants };
    expect(
      resolveTenant({ ...base, env: { NODE_ENV: "production", VERCEL_ENV: "preview" } }),
    ).toMatchObject({ slug: "ouray-demo", via: "query" });
    expect(
      resolveTenant({ ...base, env: { NODE_ENV: "production", VERCEL_ENV: "production" } }).slug,
    ).toBeNull();

    const later = { host: base.host, cookieTenant: "jw-group", tenants };
    expect(
      resolveTenant({ ...later, env: { NODE_ENV: "production", VERCEL_ENV: "preview" } }),
    ).toMatchObject({ slug: "jw-group", via: "cookie" });
    expect(
      resolveTenant({ ...later, env: { NODE_ENV: "production", VERCEL_ENV: "production" } }).slug,
    ).toBeNull();
    expect(resolveTenant({ ...later, env: { NODE_ENV: "production" } }).slug).toBeNull();
  });

  it("a real domain wins over the remembered cookie", () => {
    const r = resolveTenant({
      host: "telluridelifestyle.com",
      cookieTenant: "ouray-demo",
      env: { NODE_ENV: "development" },
      tenants,
    });
    expect(r).toMatchObject({ slug: "jw-group", via: "domain" });
  });
});

describe("fallback tenant", () => {
  const host = "tellurideliftstyle.vercel.app";

  it("TENANT_FALLBACK serves a tenant when nothing else matches", () => {
    const r = resolveTenant({ host, env: { TENANT_FALLBACK: "ouray-demo" }, tenants });
    expect(r).toMatchObject({ slug: "ouray-demo", mode: "shared", via: "fallback" });
    // A real domain still wins, and an unknown fallback is ignored.
    expect(
      resolveTenant({
        host: "telluridelifestyle.com",
        env: { TENANT_FALLBACK: "ouray-demo" },
        tenants,
      }).slug,
    ).toBe("jw-group");
    expect(resolveTenant({ host, env: { TENANT_FALLBACK: "ghost" }, tenants }).slug).toBeNull();
  });

  it("Vercel previews fall back to the first tenant; production doesn't", () => {
    const prod = { NODE_ENV: "production" };
    expect(resolveTenant({ host, env: { ...prod, VERCEL_ENV: "preview" }, tenants })).toMatchObject(
      { slug: "jw-group", via: "fallback" },
    );
    expect(
      resolveTenant({ host, env: { ...prod, VERCEL_ENV: "production" }, tenants }).slug,
    ).toBeNull();
    // The cookie from ?tenant= beats the fallback.
    expect(
      resolveTenant({
        host,
        cookieTenant: "ouray-demo",
        env: { ...prod, VERCEL_ENV: "preview" },
        tenants,
      }).slug,
    ).toBe("ouray-demo");
  });
});

describe("tenantSwitchingAllowed", () => {
  it("allows local work and Vercel previews only", () => {
    expect(tenantSwitchingAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(tenantSwitchingAllowed({ NODE_ENV: "production" })).toBe(false);
    expect(tenantSwitchingAllowed({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(true);
    expect(tenantSwitchingAllowed({ NODE_ENV: "development", VERCEL_ENV: "production" })).toBe(
      false,
    );
  });
});

describe("parseWildcardDomains", () => {
  it("accepts bare or *. bases and normalizes them", () => {
    expect(parseWildcardDomains(" *.Sites.Example.com , other.dev,, ")).toEqual([
      "sites.example.com",
      "other.dev",
    ]);
  });
});
