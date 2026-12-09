import { z } from "zod";

/**
 * Seed content for the home page. From M3 this moves into `packages/content`
 * and the database; until then the site shell reads it straight from
 * `tenants/<slug>/seed/home.json`. Every section but the hero is optional:
 * the home page leaves out a section whose list is empty.
 */
export const homeSeedSchema = z.object({
  hero: z.object({
    heading: z.string().trim().min(1, "seed/home.json needs a hero heading"),
    subheading: z.string().default(""),
  }),
  intro: z.string().default(""),
  /** Up to four headline numbers, like "$282M" / "sold since 2020". */
  stats: z
    .array(
      z.object({
        value: z.string().trim().min(1, "Each stat in seed/home.json needs a value"),
        label: z.string().trim().min(1, "Each stat in seed/home.json needs a label"),
      }),
    )
    .max(4, "Show at most four stats on the home page")
    .default([]),
  /** Short lines about the brokerage and affiliations, shown under the hero. */
  credentials: z.array(z.string().trim().min(1)).max(4, "Use at most four credentials").default([]),
  /** How the team works, as up to four short points. */
  services: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Each service in seed/home.json needs a title"),
        body: z.string().trim().min(1, "Each service in seed/home.json needs a sentence or two"),
      }),
    )
    .max(4, "Use at most four services")
    .default([]),
  /** Client words, quoted exactly. Get each author's consent before adding one. */
  testimonials: z
    .array(
      z.object({
        quote: z.string().trim().min(1, "Each testimonial in seed/home.json needs a quote"),
        name: z.string().trim().min(1, "Each testimonial in seed/home.json needs a name"),
      }),
    )
    .default([]),
});

export type HomeSeed = z.output<typeof homeSeedSchema>;

/** Starting team, imported into the database in M3. Realtors edit it in /admin after that. */
export const teamSeedSchema = z.array(
  z.object({
    name: z.string().trim().min(1, "Each person in seed/team.json needs a name"),
    title: z.string().optional(),
    license: z.string().optional(),
    phone: z
      .string()
      .regex(
        /^[0-9()+\-.\s]{7,20}$/,
        "A phone number in seed/team.json has characters that aren't digits",
      )
      .optional(),
    /** One or two sentences. The full bio comes with the team pages in M3. */
    bio: z.string().optional(),
  }),
);

export type TeamSeed = z.output<typeof teamSeedSchema>;
