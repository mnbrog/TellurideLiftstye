import { tenantConfigSchema } from "@realtor/config";
import { tenantSources } from "@/generated/tenants";

/** Slugs and domains only, small enough for the proxy. */
export const tenantDomains = tenantSources.map((src) => {
  const config = tenantConfigSchema.parse(src.config);
  return { slug: config.slug, domains: config.domains };
});

/** Request header the proxy sets. Any value sent by a client is overwritten. */
export const TENANT_HEADER = "x-tenant-slug";
export const TENANT_MODE_HEADER = "x-tenant-mode";
