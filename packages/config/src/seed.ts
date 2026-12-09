import { z } from "zod";
import { ASSET_PATH_PATTERN, SLUG_PATTERN } from "./schema.ts";

/*
 * Seed content: the first version of what a realtor edits in /admin from M3
 * on (it moves into the database then). Until that lands the site reads these
 * files from `tenants/<slug>/seed/` directly. Every message is shown to an
 * operator by `pnpm check:realtor`, so they are plain instructions.
 */

const text = (message: string) => z.string().trim().min(1, message);
const photoRef = z
  .string()
  .regex(SLUG_PATTERN, "A photo reference must be a photo id from seed/photos.json");
const paragraphs = z.array(z.string().trim().min(1)).default([]);

/* ---------------------------------------------------------------- photos */

/**
 * The tenant's photo library (seed/photos.json). Each photo lives in the
 * tenant's assets/ folder, and its credit and licence are recorded here, so a
 * photo is replaced by swapping the file and editing one entry.
 */
export const photoSeedSchema = z.object({
  id: z
    .string()
    .regex(SLUG_PATTERN, "Each photo in seed/photos.json needs an id in lower-case-with-dashes"),
  file: z
    .string()
    .regex(ASSET_PATH_PATTERN, "Each photo's file must be in assets/, like assets/photos/town.jpg"),
  alt: text("Each photo in seed/photos.json needs alt text that describes it"),
  caption: z.string().optional(),
  credit: z.object({
    name: text("Each photo needs the photographer's name (credit.name)"),
    url: z.url().optional(),
  }),
  source: z.object({
    name: text("Each photo needs its source (source.name)"),
    url: z.url().optional(),
  }),
  license: text("Each photo needs its licence, like Unsplash License"),
  /** CSS object-position for crops, like "50% 30%". */
  position: z
    .string()
    .regex(/^\d{1,3}% \d{1,3}%$/, "A photo position looks like 50% 30%")
    .optional(),
});

export const photosSeedSchema = z.array(photoSeedSchema).default([]);
export type PhotoSeed = z.output<typeof photoSeedSchema>;

/* ------------------------------------------------------------------ home */

export const homeSeedSchema = z.object({
  hero: z.object({
    heading: text("seed/home.json needs a hero heading"),
    subheading: z.string().default(""),
    /** A photo id for a full-bleed hero. Without one, the theme draws its artwork. */
    photo: photoRef.optional(),
  }),
  intro: z.string().default(""),
  /** Up to four headline numbers, like "$282M" / "sold since 2020". */
  stats: z
    .array(
      z.object({
        value: text("Each stat in seed/home.json needs a value"),
        label: text("Each stat in seed/home.json needs a label"),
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
        title: text("Each service in seed/home.json needs a title"),
        body: text("Each service in seed/home.json needs a sentence or two"),
      }),
    )
    .max(4, "Use at most four services")
    .default([]),
  /** Client words, quoted exactly. Get each author's consent before adding one. */
  testimonials: z
    .array(
      z.object({
        quote: text("Each testimonial in seed/home.json needs a quote"),
        name: text("Each testimonial in seed/home.json needs a name"),
      }),
    )
    .default([]),
  /** Area slugs to feature on the home page, in order. Empty means the first few. */
  featuredAreas: z.array(z.string().regex(SLUG_PATTERN)).default([]),
  /** A photo id for the band that introduces the team and the story. */
  storyPhoto: photoRef.optional(),
});

export type HomeSeed = z.output<typeof homeSeedSchema>;

/* ------------------------------------------------------------------ team */

/** Starting team, imported into the database in M3. Realtors edit it in /admin after that. */
export const teamSeedSchema = z.array(
  z.object({
    name: text("Each person in seed/team.json needs a name"),
    title: z.string().optional(),
    license: z.string().optional(),
    phone: z
      .string()
      .regex(
        /^[0-9()+\-.\s]{7,20}$/,
        "A phone number in seed/team.json has characters that aren't digits",
      )
      .optional(),
    email: z.email("An email in seed/team.json doesn't look right").optional(),
    /** One or two sentences, for cards. */
    bio: z.string().optional(),
    /** The longer story for the agent's own page. */
    story: paragraphs,
    /** What they know best, like "Mountain Village condos". Short phrases. */
    focus: z.array(z.string().trim().min(1)).default([]),
    /** A photo id for a headshot. Until there is one, the site shows a monogram. */
    photo: photoRef.optional(),
  }),
);

export type TeamSeed = z.output<typeof teamSeedSchema>;
export type TeamMemberSeed = TeamSeed[number];

/* ----------------------------------------------------------------- areas */

/** Area guides (seed/areas.json), one per area in config.areas. */
export const areaGuideSeedSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN, "Each area guide needs the slug of an area in config.ts"),
  /** A short line under the name, like "The town in the box canyon". */
  tagline: z.string().default(""),
  /** One sentence for cards and search results. */
  summary: z.string().default(""),
  /** The guide itself: what it's like to live there and how you get around. */
  body: paragraphs,
  /** Quick facts, like { label: "To the gondola", value: "5 minutes on foot" }. */
  facts: z
    .array(
      z.object({ label: text("Each fact needs a label"), value: text("Each fact needs a value") }),
    )
    .default([]),
  hero: photoRef.optional(),
  gallery: z.array(photoRef).default([]),
});

export const areasSeedSchema = z.array(areaGuideSeedSchema).default([]);
export type AreaGuideSeed = z.output<typeof areaGuideSeedSchema>;

/* ----------------------------------------------------------------- pages */

/** Rejects a list where two items share a heading; pages key their rows on it. */
function noRepeats<T>(key: (item: T) => string, what: string) {
  return (items: T[], ctx: z.RefinementCtx) => {
    const seen = new Set<string>();
    for (const item of items) {
      const k = key(item).trim().toLowerCase();
      if (seen.has(k)) {
        ctx.addIssue({
          code: "custom",
          message: `Two ${what} in seed/pages.json are the same: "${key(item)}". Remove or reword one.`,
        });
      }
      seen.add(k);
    }
  };
}

const pageSeedSchema = z.object({
  eyebrow: z.string().optional(),
  title: text("Each page in seed/pages.json needs a title"),
  /** The opening paragraph. Also used as the page's meta description. */
  lede: text("Each page in seed/pages.json needs a lede (opening paragraph)"),
  hero: photoRef.optional(),
  sections: z
    .array(z.object({ heading: text("Each section needs a heading"), body: paragraphs }))
    .superRefine(noRepeats((s) => s.heading, "section headings"))
    .default([]),
  /** Numbered steps, for the buying and selling guides. */
  steps: z
    .array(
      z.object({
        title: text("Each step needs a title"),
        body: text("Each step needs a sentence or two"),
      }),
    )
    .superRefine(noRepeats((s) => s.title, "step titles"))
    .default([]),
  faq: z
    .array(
      z.object({
        question: text("Each FAQ needs a question"),
        answer: text("Each FAQ needs an answer"),
      }),
    )
    .superRefine(noRepeats((f) => f.question, "FAQ questions"))
    .default([]),
  /** Short titled points shown as a row: values, how we market a home, and so on. */
  highlightsHeading: z.string().optional(),
  highlights: z
    .array(
      z.object({
        title: text("Each highlight needs a title"),
        body: text("Each highlight needs a sentence or two"),
      }),
    )
    .superRefine(noRepeats((h) => h.title, "highlight titles"))
    .default([]),
  /** Press and print mentions. Add a link when there is one. */
  press: z
    .array(
      z.object({
        outlet: text("Each press item needs the outlet, like Forbes"),
        title: text("Each press item needs the article title"),
        date: z.string().optional(),
        url: z.url("A press link must be a full URL, starting with https://").optional(),
      }),
    )
    .default([]),
});

/** Intro text for list pages (/areas, /team). Optional: the site writes a plain default. */
const introSeedSchema = z.object({
  eyebrow: z.string().optional(),
  title: text("Each intro in seed/pages.json needs a title"),
  lede: text("Each intro in seed/pages.json needs a lede"),
  hero: photoRef.optional(),
});

/** Copy for the standard pages (seed/pages.json). */
export const pagesSeedSchema = z.object({
  about: pageSeedSchema,
  buying: pageSeedSchema,
  selling: pageSeedSchema,
  contact: pageSeedSchema,
  areas: introSeedSchema.optional(),
  team: introSeedSchema.optional(),
});

export type PageSeed = z.output<typeof pageSeedSchema>;
export type PagesSeed = z.output<typeof pagesSeedSchema>;
export const pageKeys = ["about", "buying", "selling", "contact"] as const;
export type PageKey = (typeof pageKeys)[number];
