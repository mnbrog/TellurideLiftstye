import { z } from "zod";

/**
 * Seed content for the home page. From M3 this moves into `packages/content`
 * and the database; until then the site shell reads it straight from
 * `tenants/<slug>/seed/home.json`.
 */
export const homeSeedSchema = z.object({
  hero: z.object({
    heading: z.string().trim().min(1, "seed/home.json needs a hero heading"),
    subheading: z.string().default(""),
  }),
  intro: z.string().default(""),
});

export type HomeSeed = z.output<typeof homeSeedSchema>;

/** Starting team, imported into the database in M3. Realtors edit it in /admin after that. */
export const teamSeedSchema = z.array(
  z.object({
    name: z.string().trim().min(1, "Each person in seed/team.json needs a name"),
    title: z.string().optional(),
    license: z.string().optional(),
  }),
);

export type TeamSeed = z.output<typeof teamSeedSchema>;
