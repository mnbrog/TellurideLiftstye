/**
 * Maps a request to a tenant slug. Pure, so the proxy and tests share it.
 *
 * Order:
 *  1. Standalone mode: TENANT_DEFAULT names the only tenant this deployment serves.
 *  2. Outside production, `?tenant=<slug>` switches tenants for local work.
 *  3. Shared mode: the host is looked up in TENANT_DOMAINS, then in each tenant's `domains`.
 *  4. `<slug>.localhost` for local work.
 *  5. Outside production, the tenant last picked with `?tenant=` (a cookie the
 *     proxy sets), so links keep working on plain localhost.
 */

export interface ResolveInput {
  host: string | null | undefined;
  searchTenant?: string | null;
  /** The dev cookie set by an earlier `?tenant=` (ignored in production). */
  cookieTenant?: string | null;
  env: {
    TENANT_DEFAULT?: string;
    TENANT_DOMAINS?: string;
    NODE_ENV?: string;
  };
  /** Known tenants and their configured production domains. */
  tenants: ReadonlyArray<{ slug: string; domains: readonly string[] }>;
}

export type ResolveResult =
  | {
      slug: string;
      mode: "standalone" | "shared";
      via: "default" | "query" | "domain" | "localhost" | "cookie";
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

  const isProduction = input.env.NODE_ENV === "production";
  const query = input.searchTenant?.trim();
  if (!isProduction && query && known.has(query)) {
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

  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    if (known.has(sub)) return { slug: sub, mode: "shared", via: "localhost" };
  }

  const remembered = input.cookieTenant?.trim();
  if (!isProduction && remembered && known.has(remembered)) {
    return { slug: remembered, mode: "shared", via: "cookie" };
  }

  return { slug: null, mode: "shared", reason: `No site is set up for "${host || "(no host)"}"` };
}
