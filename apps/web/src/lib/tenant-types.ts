import type { HomeSeed, TeamSeed, TenantConfig } from "@realtor/config";

export interface Tenant {
  config: TenantConfig;
  home: HomeSeed;
  team: TeamSeed;
}
