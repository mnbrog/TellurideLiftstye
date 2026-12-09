import "server-only";
import {
  areasSeedSchema,
  homeSeedSchema,
  pagesSeedSchema,
  photosSeedSchema,
  teamSeedSchema,
  tenantConfigSchema,
} from "@realtor/config";
import { tenantSources } from "@/generated/tenants";
import { buildTenant } from "@/lib/tenant-model";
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
    map.set(
      src.slug,
      buildTenant({
        config: config.data,
        home: homeSeedSchema.parse(src.home),
        team: teamSeedSchema.parse(src.team),
        areas: areasSeedSchema.parse(src.areas),
        pages: pagesSeedSchema.parse(src.pages),
        photos: photosSeedSchema.parse(src.photos),
        images: src.images,
      }),
    );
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
