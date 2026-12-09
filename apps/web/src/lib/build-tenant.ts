import {
  areasSeedSchema,
  homeSeedSchema,
  teamSeedSchema,
  testimonialsSeedSchema,
  type TenantConfig,
} from "@realtor/config";
import type { Tenant } from "@/lib/tenant-types";

export function personSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Turns a tenant's validated config and raw seed files into what pages use. */
export function buildTenant(
  config: TenantConfig,
  raw: { home: unknown; team: unknown; testimonials?: unknown; areas?: unknown },
): Tenant {
  const guides = areasSeedSchema.parse(raw.areas ?? {}).items;
  return {
    config,
    home: homeSeedSchema.parse(raw.home),
    team: teamSeedSchema.parse(raw.team).map((p) => ({ ...p, slug: p.slug ?? personSlug(p.name) })),
    testimonials: testimonialsSeedSchema.parse(raw.testimonials ?? {}).items,
    guides: Object.fromEntries(guides.map((g) => [g.slug, g])),
  };
}
