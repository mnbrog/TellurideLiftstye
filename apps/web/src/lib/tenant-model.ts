import type { StaticImageData } from "next/image";
import type {
  AreaGuideSeed,
  HomeSeed,
  PagesSeed,
  PhotoSeed,
  TeamSeed,
  TenantConfig,
} from "@realtor/config";
import { slugify } from "@/lib/format";
import type { Area, TeamMember, Tenant, TenantImages, TenantPhoto } from "@/lib/tenant-types";

/** Joins a tenant's config, seed files and imported images into one model. */
export function buildTenant(input: {
  config: TenantConfig;
  home: HomeSeed;
  team: TeamSeed;
  areas?: AreaGuideSeed[];
  pages?: PagesSeed;
  photos?: PhotoSeed[];
  images?: TenantImages & { photos?: Record<string, StaticImageData> };
}): Tenant {
  const { photos: photoFiles = {}, ...logos } = input.images ?? {};
  const photos = new Map<string, TenantPhoto>();
  for (const p of input.photos ?? []) {
    const image = photoFiles[p.id];
    if (image) photos.set(p.id, { ...p, image });
  }
  const guides = new Map((input.areas ?? []).map((g) => [g.slug, g]));
  const areas: Area[] = input.config.areas.map((a) => ({ ...a, guide: guides.get(a.slug) }));
  const team: TeamMember[] = input.team.map((m) => ({ ...m, slug: slugify(m.name) }));
  return {
    config: input.config,
    home: input.home,
    team,
    areas,
    pages: input.pages,
    photos,
    images: logos,
  };
}

export function getPhoto(tenant: Tenant, id: string | undefined): TenantPhoto | undefined {
  return id ? tenant.photos?.get(id) : undefined;
}

export function getArea(tenant: Tenant, slug: string): Area | undefined {
  return tenant.areas?.find((a) => a.slug === slug);
}

export function listAreas(tenant: Tenant): Area[] {
  return tenant.areas ?? tenant.config.areas.map((a) => ({ ...a }));
}

/** The home page's featured areas, or the first six when none are chosen. */
export function featuredAreas(tenant: Tenant): Area[] {
  const all = listAreas(tenant);
  const picked = tenant.home.featuredAreas
    .map((slug) => all.find((a) => a.slug === slug))
    .filter((a): a is Area => Boolean(a));
  return picked.length ? picked : all.slice(0, 6);
}

export function getMember(tenant: Tenant, slug: string): TeamMember | undefined {
  return tenant.team.find((m) => m.slug === slug);
}

/** Other areas, closest first (by center), for "nearby" rows. */
export function nearbyAreas(tenant: Tenant, slug: string, count = 3): Area[] {
  const all = listAreas(tenant);
  const here = all.find((a) => a.slug === slug);
  const others = all.filter((a) => a.slug !== slug);
  if (!here?.center) return others.slice(0, count);
  const [x, y] = here.center;
  const dist = (a: Area) =>
    a.center
      ? Math.hypot((a.center[0] - x) * Math.cos((y * Math.PI) / 180), a.center[1] - y)
      : Infinity;
  return others.sort((a, b) => dist(a) - dist(b)).slice(0, count);
}
