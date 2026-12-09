import { z } from "zod";

/**
 * The shape of `tenants/<slug>/config.ts`.
 *
 * This file holds setup, branding and legal text only. Day-to-day content
 * (bio, team, pages) lives in the database from M3 on and is edited in /admin.
 * Every message here is shown to the operator by `pnpm check:realtor`, so
 * write them as plain instructions.
 */

const hexColor = (what: string) =>
  z.string().regex(/^#[0-9a-fA-F]{6}$/, `${what} must be a 6-digit hex color, like #1f2a33`);

const nonEmpty = (message: string) => z.string().trim().min(1, message);

const fontStack = z
  .string()
  .regex(
    /^[\w\s,"'-]+$/,
    "A font list may only use letters, digits, spaces, commas, quotes and dashes",
  );

/** An image inside the tenant folder's assets/, like assets/logo.png. No "..", no URLs. */
export const ASSET_PATH_PATTERN =
  /^assets\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)*\.(?:png|svg|webp|jpe?g)$/;

/** Kept for code written before photos shared the pattern. */
export const LOGO_PATH_PATTERN = ASSET_PATH_PATTERN;

const logoPath = z
  .string()
  .regex(
    ASSET_PATH_PATTERN,
    "Put the logo in the tenant's assets/ folder and give its path, like assets/logo.png (PNG, SVG, WebP or JPEG)",
  );

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const themePresetNames = ["editorial", "modern"] as const;
export type ThemePresetName = (typeof themePresetNames)[number];

const lngLat = z.tuple([
  z.number().min(-180, "Longitude is between -180 and 180").max(180),
  z.number().min(-90, "Latitude is between -90 and 90").max(90),
]);

const areaSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN, "Each area needs a slug in lower-case-with-dashes"),
  name: nonEmpty("Each area needs a name"),
  /** Rough middle of the area as [longitude, latitude], for maps and sample listings. */
  center: lngLat.optional(),
  /** Typical elevation in feet, shown as a detail on area pages and cards. */
  elevationFt: z.number().int().min(-300).max(15000).optional(),
});

const addressSchema = z.object({
  street: nonEmpty("Add the office street address"),
  city: nonEmpty("Add the office city"),
  region: nonEmpty("Add the office state"),
  postalCode: nonEmpty("Add the office ZIP code"),
  /** [longitude, latitude] of the door, for the office map on About and Contact. */
  location: lngLat.optional(),
});

export const tenantConfigSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN, "The slug must be lower-case words joined by dashes"),
  name: nonEmpty("Add the business name"),
  tagline: z.string().default(""),
  brokerage: z.object({
    name: nonEmpty("Add the brokerage name"),
    office: addressSchema.optional(),
  }),
  contact: z.object({
    phone: z
      .string()
      .trim()
      .min(1, "Add a phone number")
      .regex(/^[0-9()+\-.\s]{7,20}$/, "The phone number has characters that aren't digits"),
    /** Public email shown on the site. Lead routing addresses live in env, not here. */
    email: z.email("The email address doesn't look right").optional(),
  }),
  region: z.object({
    city: nonEmpty("Add the main city"),
    state: z.string().regex(/^[A-Z]{2}$/, "Use the two-letter state code, like CO"),
    timezone: nonEmpty("Add a timezone, like America/Denver"),
  }),
  areas: z.array(areaSchema).min(1, "Add at least one service area"),
  theme: z.object({
    preset: z.enum(themePresetNames, "Pick a theme preset: editorial or modern"),
    colors: z.object({
      /** Main text and dark backgrounds. */
      ink: hexColor("The ink color"),
      /** Buttons and links. Must be readable on paper. */
      accent: hexColor("The accent color"),
      /** Page background. */
      paper: hexColor("The paper color"),
      /**
       * Optional: labels and large numbers on dark bands. Defaults to the
       * accent lightened toward paper. Must be readable on ink.
       */
      highlight: hexColor("The highlight color").optional(),
    }),
    /** CSS font-family lists. Letters, digits, spaces, commas, quotes and dashes only. */
    fonts: z
      .object({
        heading: fontStack.optional(),
        body: fontStack.optional(),
      })
      .default({}),
  }),
  /**
   * Logo files in the tenant's assets/ folder. `src` sits on light backgrounds
   * (the header); `onDark` is an optional light-colored version for dark bands
   * (the footer). `lockup` is an optional full logo with the brokerage and
   * affiliations, for light backgrounds; the home page shows it in place of
   * the credentials line. The build imports them, so Next serves them with
   * hashed URLs.
   */
  logo: z
    .object({
      src: logoPath,
      alt: nonEmpty("Add the logo's alt text"),
      onDark: z
        .object({
          src: logoPath,
          alt: nonEmpty("Add alt text for the logo used on dark backgrounds"),
        })
        .optional(),
      lockup: z
        .object({
          src: logoPath,
          alt: nonEmpty("Add alt text for the full logo lockup"),
        })
        .optional(),
    })
    .optional(),
  /** Production hostnames for this realtor, e.g. ["example.com", "www.example.com"]. */
  domains: z.array(z.string().regex(/^[a-z0-9.-]+$/, "Domains are lower-case hostnames only")),
  mls: z.object({
    name: nonEmpty("Add the MLS's name"),
    /** Prefix for this realtor's env vars, e.g. JW_GROUP → JW_GROUP_RESO_BASE_URL. */
    envPrefix: z.string().regex(/^[A-Z][A-Z0-9_]*$/, "The env prefix must be UPPER_SNAKE_CASE"),
    /** Shapes the invented listings shown before the MLS feed is connected. */
    sample: z
      .object({
        /** Typical single-family price range in dollars, [low, high]. */
        priceRange: z
          .tuple([z.number().int().positive(), z.number().int().positive()])
          .refine(([low, high]) => low < high, "The sample price range must go from low to high"),
      })
      .optional(),
  }),
  idx: z.object({
    disclaimer: nonEmpty("The IDX disclaimer is empty"),
    showListingOffice: z.boolean().default(true),
    showListingAgent: z.boolean().default(false),
    soldDataAllowed: z.boolean().default(false),
    /** Set to true once the MLS has confirmed the wording in writing. */
    confirmedWithMls: z.boolean().default(false),
  }),
  compliance: z.object({
    fairHousingStatement: nonEmpty("Add the fair-housing statement"),
    leadConsent: nonEmpty("Add the consent text shown on lead forms"),
  }),
  social: z
    .object({
      facebook: z.url().optional(),
      instagram: z.url().optional(),
      tiktok: z.url().optional(),
    })
    .default({}),
  map: z.object({
    center: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
    zoom: z.number().min(1).max(20),
  }),
  /**
   * Starting values for the mortgage estimate on listing pages and /buying.
   * People can change them; the page says they are examples, not a quote.
   */
  mortgage: z
    .object({
      /** Example annual interest rate, in percent. Review it every few months. */
      ratePct: z
        .number()
        .min(0.5, "The example mortgage rate looks too low")
        .max(20, "The example mortgage rate looks too high")
        .default(6.5),
      downPaymentPct: z.number().min(0).max(100).default(20),
      termYears: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)]).default(30),
      /** Homeowner's insurance per year, as a percent of the price. */
      insurancePct: z.number().min(0).max(5).default(0.35),
    })
    .default({ ratePct: 6.5, downPaymentPct: 20, termYears: 30, insurancePct: 0.35 }),
  /** Optional, tenant-only features. Shared code checks these flags, never the slug. */
  modules: z.record(z.string(), z.boolean()).default({}),
});

/** What a tenant writes in config.ts (defaults may be left out). */
export type TenantConfigInput = z.input<typeof tenantConfigSchema>;
/** What the app uses after defaults are applied. */
export type TenantConfig = z.output<typeof tenantConfigSchema>;
