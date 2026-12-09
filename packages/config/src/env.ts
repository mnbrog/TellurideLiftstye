/** Per-tenant env var names. Secrets never live in config files. */

export const MLS_ENV_KEYS = [
  "RESO_BASE_URL",
  "RESO_ACCESS_TOKEN",
  "RESO_TOKEN_URL",
  "RESO_CLIENT_ID",
  "RESO_CLIENT_SECRET",
] as const;

export type MlsEnvKey = (typeof MLS_ENV_KEYS)[number];

export function slugToEnvPrefix(slug: string): string {
  return slug.toUpperCase().replace(/-/g, "_");
}

export function tenantEnvName(prefix: string, key: MlsEnvKey): string {
  return `${prefix}_${key}`;
}

export type MlsCredentialState = "sample" | "token" | "oauth" | "incomplete";

/**
 * Which MLS source a tenant will use. With nothing set, the tenant runs on
 * sample listings, which must always work.
 */
export function mlsCredentialState(
  prefix: string,
  env: Record<string, string | undefined>,
): { state: MlsCredentialState; missing: string[] } {
  const get = (k: MlsEnvKey) => env[tenantEnvName(prefix, k)]?.trim() || undefined;
  const base = get("RESO_BASE_URL");
  const token = get("RESO_ACCESS_TOKEN");
  const oauthKeys = ["RESO_TOKEN_URL", "RESO_CLIENT_ID", "RESO_CLIENT_SECRET"] as const;
  const oauthSet = oauthKeys.filter((k) => get(k));

  if (!base && !token && oauthSet.length === 0) return { state: "sample", missing: [] };
  if (base && token) return { state: "token", missing: [] };
  if (base && oauthSet.length === oauthKeys.length) return { state: "oauth", missing: [] };

  const missing: string[] = [];
  if (!base) missing.push(tenantEnvName(prefix, "RESO_BASE_URL"));
  if (!token) {
    for (const k of oauthKeys) if (!get(k)) missing.push(tenantEnvName(prefix, k));
  }
  return { state: "incomplete", missing };
}
