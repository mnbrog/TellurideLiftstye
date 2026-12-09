/**
 * Maps a request to a tenant slug. Pure, so the proxy and tests share it.
 *
 * Order:
 *  1. Standalone mode: TENANT_DEFAULT names the only tenant this deployment serves.
 *  2. Where switching is allowed (local work and Vercel preview deployments),
 *     `?tenant=<slug>` picks a tenant.
 *  3. Shared mode: the host is looked up in TENANT_DOMAINS, then in each tenant's `domains`.
 *  4. `<slug>.<base>` for each base in TENANT_WILDCARD_DOMAINS (a wildcard domain).
 *  5. `<slug>.localhost` for local work.
 *  6. Where switching is allowed, the tenant last picked with `?tenant=` (a cookie the
 *     proxy sets), so links keep working on plain localhost.
 *  7. TENANT_FALLBACK, then (on Vercel previews only) the first tenant, so a
 *     deployment never shows the "no site here" page for an unknown host.
 */

export interface ResolveInput {
  host: string | null | undefined;
  searchTenant?: string | null;
  /** The cookie set by an earlier `?tenant=` (ignored where switching isn't allowed). */
  cookieTenant?: string | null;
  env: {
    TENANT_DEFAULT?: string;
    TENANT_DOMAINS?: string;
    /** Shared mode: the tenant to serve when nothing else matches. */
    TENANT_FALLBACK?: string;
    /** Comma-separated base domains: `<slug>.<base>` serves that tenant. */
    TENANT_WILDCARD_DOMAINS?: string;
    NODE_ENV?: string;
    /** Set by Vercel: "production", "preview" or "development". */
    VERCEL_ENV?: string;
  };
  /** Known tenants and their configured production domains. */
  tenants: ReadonlyArray<{ slug: string; domains: readonly string[] }>;
}

export type ResolveResult =
  | {
      slug: string;
      mode: "standalone" | "shared";
      via: "default" | "query" | "domain" | "wildcard" | "localhost" | "cookie" | "fallback";
    }
  | { slug: null; mode: "standalone" | "shared"; reason: string };

export function normalizeHost(host: string | null | undefined): string {
  if (!host) return "";
  let h = host.trim().toLowerCase();
  // Strip a port, but keep IPv6 brackets intact.
  if (h.startsWith("[")) {
    const end = h.indexOf("]");
    h = end === -1 ? h : h.slice(0, end + 1);
  } else {
    h = h.replace(/:\d+$/, "");
  }
  if (h.endsWith(".")) h = h.slice(0, -1);
  return h.startsWith("www.") ? h.slice(4) : h;
}

/** Parses "a.com=slug-a,b.com=slug-b" (whitespace and empty entries ignored). */
export function parseTenantDomains(value: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!value) return map;
  for (const pair of value.split(",")) {
    const [host, slug] = pair.split("=").map((s) => s.trim());
    if (host && slug) map.set(normalizeHost(host), slug);
  }
  return map;
}

/**
 * Whether `?tenant=` (and the cookie it sets) may switch tenants: in local
 * work, and on Vercel preview deployments, which Vercel keeps behind its own
 * login by default. Never on a production deployment.
 */
export function tenantSwitchingAllowed(env: { NODE_ENV?: string; VERCEL_ENV?: string }): boolean {
  if (env.VERCEL_ENV === "preview") return true;
  if (env.VERCEL_ENV === "production") return false;
  return env.NODE_ENV !== "production";
}

/** Parses "a.com, *.b.com" into normalized base domains. */
export function parseWildcardDomains(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((d) => normalizeHost(d.trim().replace(/^\*\./, "")))
    .filter(Boolean);
}

export function resolveTenant(input: ResolveInput): ResolveResult {
  const known = new Set(input.tenants.map((t) => t.slug));
  const standalone = input.env.TENANT_DEFAULT?.trim();

  if (standalone) {
    return known.has(standalone)
      ? { slug: standalone, mode: "standalone", via: "default" }
      : {
          slug: null,
          mode: "standalone",
          reason: `TENANT_DEFAULT is "${standalone}", which isn't a tenant folder`,
        };
  }

  const canSwitch = tenantSwitchingAllowed(input.env);
  const query = input.searchTenant?.trim();
  if (canSwitch && query && known.has(query)) {
    return { slug: query, mode: "shared", via: "query" };
  }

  const host = normalizeHost(input.host);
  const fromEnv = parseTenantDomains(input.env.TENANT_DOMAINS).get(host);
  if (fromEnv && known.has(fromEnv)) return { slug: fromEnv, mode: "shared", via: "domain" };

  for (const t of input.tenants) {
    if (t.domains.some((d) => normalizeHost(d) === host)) {
      return { slug: t.slug, mode: "shared", via: "domain" };
    }
  }

  for (const base of parseWildcardDomains(input.env.TENANT_WILDCARD_DOMAINS)) {
    if (host.endsWith(`.${base}`)) {
      const sub = host.slice(0, -(base.length + 1));
      if (known.has(sub)) return { slug: sub, mode: "shared", via: "wildcard" };
    }
  }

  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    if (known.has(sub)) return { slug: sub, mode: "shared", via: "localhost" };
  }

  const remembered = input.cookieTenant?.trim();
  if (canSwitch && remembered && known.has(remembered)) {
    return { slug: remembered, mode: "shared", via: "cookie" };
  }

  const fallback = input.env.TENANT_FALLBACK?.trim();
  if (fallback && known.has(fallback)) return { slug: fallback, mode: "shared", via: "fallback" };
  const first = input.tenants[0]?.slug;
  if (input.env.VERCEL_ENV === "preview" && first) {
    return { slug: first, mode: "shared", via: "fallback" };
  }

  return { slug: null, mode: "shared", reason: `No site is set up for "${host || "(no host)"}"` };
}
