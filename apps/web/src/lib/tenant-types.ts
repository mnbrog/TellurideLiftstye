import type { StaticImageData } from "next/image";
import type { HomeSeed, TeamSeed, TenantConfig } from "@realtor/config";

/** Images from the tenant's assets/ folder, imported by the generated registry. */
export interface TenantImages {
  /** For light backgrounds (the header). */
  logo?: StaticImageData;
  /** A light-colored version for dark bands (the footer). */
  logoOnDark?: StaticImageData;
  /** The full logo with brokerage and affiliations, for light backgrounds. */
  logoLockup?: StaticImageData;
}

export interface Tenant {
  config: TenantConfig;
  home: HomeSeed;
  team: TeamSeed;
  images?: TenantImages;
}
