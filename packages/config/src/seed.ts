import { z } from "zod";

/**
 * Seed content: the first version of a realtor's content, imported into the
 * database in M3 and edited in /admin after that. Until then the site reads it
 * straight from `tenants/<slug>/seed/`. Keys starting with `_` (like `_source`)
 * are notes for people and are ignored.
 */

export const homeSeedSchema = z.object({
  hero: z.object({
    heading: z.string().trim().min(1, "seed/home.json needs a hero heading"),
    subheading: z.string().default(""),
  }),
  intro: z.string().default(""),
  stats: z.array(z.object({ value: z.string().min(1), label: z.string().min(1) })).default([]),
  /** Shown under the stats, e.g. where they come from and as of when. */
  statsNote: z.string().default(""),
  services: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).default([]),
  press: z
    .array(
      z.object({
        outlet: z.string().min(1),
        title: z.string().min(1),
        date: z.string().optional(),
        url: z.url().optional(),
      }),
    )
    .default([]),
});

export type HomeSeed = z.output<typeof homeSeedSchema>;

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slugs are lower-case words joined by dashes");

export const teamSeedSchema = z.array(
  z.object({
    slug: slug.optional(),
    name: z.string().trim().min(1, "Each person in seed/team.json needs a name"),
    title: z.string().optional(),
    license: z.string().optional(),
    phone: z.string().optional(),
    email: z.email().optional(),
    bio: z.array(z.string()).default([]),
    /** Where the text came from, for the people who maintain it. Not shown. */
    source: z.string().optional(),
  }),
);

export type TeamSeed = z.output<typeof teamSeedSchema>;
export type TeamMember = TeamSeed[number];

export const testimonialsSeedSchema = z.object({
  items: z
    .array(
      z.object({
        quote: z.string().trim().min(1, "Each testimonial needs a quote"),
        author: z.string().trim().min(1, "Each testimonial needs an author"),
      }),
    )
    .default([]),
});

export type TestimonialsSeed = z.output<typeof testimonialsSeedSchema>;

export const areasSeedSchema = z.object({
  items: z
    .array(
      z.object({
        slug,
        summary: z.string().default(""),
        body: z.array(z.string()).default([]),
        source: z.string().optional(),
      }),
    )
    .default([]),
});

export type AreasSeed = z.output<typeof areasSeedSchema>;
export type AreaGuide = AreasSeed["items"][number];
