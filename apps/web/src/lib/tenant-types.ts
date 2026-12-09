import type {
  AreaGuide,
  HomeSeed,
  TeamMember,
  TenantConfig,
  TestimonialsSeed,
} from "@realtor/config";

export type Person = TeamMember & { slug: string };

export interface Tenant {
  config: TenantConfig;
  home: HomeSeed;
  /** Every person has a slug, for /team/<slug>. */
  team: Person[];
  testimonials: TestimonialsSeed["items"];
  /** Area guides by area slug. Areas without a guide just list homes. */
  guides: Record<string, AreaGuide>;
}
