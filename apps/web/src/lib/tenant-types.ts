import type { StaticImageData } from "next/image";
import type {
  AreaGuideSeed,
  HomeSeed,
  PagesSeed,
  PhotoSeed,
  TeamMemberSeed,
  TenantConfig,
} from "@realtor/config";

/** Logos from the tenant's assets/ folder, imported by the generated registry. */
export interface TenantImages {
  /** For light backgrounds (the header). */
  logo?: StaticImageData;
  /** A light-colored version for dark bands (the footer). */
  logoOnDark?: StaticImageData;
  /** The full logo with brokerage and affiliations, for light backgrounds. */
  logoLockup?: StaticImageData;
}

/** A library photo: its file (with size and blur placeholder) plus credit and alt text. */
export interface TenantPhoto extends PhotoSeed {
  image: StaticImageData;
}

export interface TeamMember extends TeamMemberSeed {
  /** URL slug for /team/<slug>, made from the name. */
  slug: string;
}

/** An area from config, with its guide from seed/areas.json when there is one. */
export interface Area {
  slug: string;
  name: string;
  center?: [number, number];
  elevationFt?: number;
  guide?: AreaGuideSeed;
}

export interface Tenant {
  config: TenantConfig;
  home: HomeSeed;
  team: TeamMember[];
  areas?: Area[];
  pages?: PagesSeed;
  photos?: Map<string, TenantPhoto>;
  images?: TenantImages;
}
