import "server-only";
import { homeSeedSchema, teamSeedSchema, tenantConfigSchema } from "@realtor/config";
import { tenantSources } from "@/generated/tenants";
import type { Tenant } from "@/lib/tenant-types";

export type { Tenant };

function load(): Map<string, Tenant> {
  const map = new Map<string, Tenant>();
  for (const src of tenantSources) {
    const config = tenantConfigSchema.safeParse(src.config);
    if (!config.success) {
      throw new Error(
        `tenants/${src.slug}/config.ts is invalid. Run \`pnpm check:realtor ${src.slug}\`.`,
      );
    }
    map.set(src.slug, {
      config: config.data,
      home: homeSeedSchema.parse(src.home),
      team: teamSeedSchema.parse(src.team),
      images: src.images,
    });
  }
  return map;
}

const tenants = load();

export function getTenant(slug: string | null | undefined): Tenant | undefined {
  return slug ? tenants.get(slug) : undefined;
}

export function listTenants(): Tenant[] {
  return [...tenants.values()];
}
