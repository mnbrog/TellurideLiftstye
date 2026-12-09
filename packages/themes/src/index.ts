import { derivedColors, mix, type TenantConfig, type ThemePresetName } from "@realtor/config";

/**
 * A theme preset sets layout and type. A tenant's colors and fonts override
 * its tokens as CSS custom properties on <html>, so no tenant's values are
 * compiled into shared code. Presets share components and the performance budget.
 */
export interface ThemePreset {
  name: ThemePresetName;
  label: string;
  description: string;
  fonts: { heading: string; body: string };
  /** Corner radius for cards, inputs and buttons. */
  radius: string;
  /** Hero layout on the home page. */
  hero: "full-bleed" | "split";
  /** Heading style. */
  headingCase: "none" | "uppercase";
  headingWeight: number;
  /** Section spacing multiplier, applied to the base spacing. */
  sectionSpace: string;
  /** Letter spacing for large headings. Serifs sit tighter than the sans. */
  headingTracking: string;
  /** Card style for team, areas and (from M2) listings. */
  card: "flat" | "raised";
}

/*
 * The app self-hosts Newsreader and Inter with next/font/local and exposes them
 * as --font-newsreader and --font-inter (see apps/web/src/app/fonts.ts). The
 * named families after them are fallbacks for anything rendered outside the app.
 */
const serifStack =
  'var(--font-newsreader, Newsreader), "Iowan Old Style", "Palatino Linotype", Georgia, serif';
const sansTail =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const sansStack = `var(--font-inter, Inter), ${sansTail}`;
const editorialSansStack = `var(--font-instrument-sans, "Instrument Sans"), ${sansTail}`;

export const presets: Record<ThemePresetName, ThemePreset> = {
  editorial: {
    name: "editorial",
    label: "Editorial",
    description: "Big photography, generous white space, a serif for headings.",
    fonts: { heading: serifStack, body: editorialSansStack },
    radius: "2px",
    hero: "full-bleed",
    headingCase: "none",
    headingWeight: 400,
    sectionSpace: "7rem",
    headingTracking: "-0.015em",
    card: "flat",
  },
  modern: {
    name: "modern",
    label: "Modern",
    description: "Clean sans-serif throughout, rounded cards, a split hero.",
    fonts: { heading: sansStack, body: sansStack },
    radius: "12px",
    hero: "split",
    headingCase: "none",
    headingWeight: 650,
    sectionSpace: "5rem",
    headingTracking: "-0.03em",
    card: "raised",
  },
};

export function getPreset(name: ThemePresetName): ThemePreset {
  return presets[name];
}

export { mix };

/**
 * CSS custom properties for a tenant: the preset's tokens, then the tenant's
 * colors and fonts on top. Values come from validated config only.
 */
export function themeCssVars(theme: TenantConfig["theme"]): Record<string, string> {
  const preset = getPreset(theme.preset);
  const { ink, accent, paper } = theme.colors;
  const derived = derivedColors(theme.colors);
  return {
    "--t-color-ink": ink,
    "--t-color-accent": accent,
    "--t-color-paper": paper,
    "--t-color-muted": derived.muted,
    "--t-color-line": mix(ink, paper, 0.85),
    "--t-color-surface": mix(paper, "#ffffff", 0.6),
    "--t-color-sunken": derived.sunken,
    /** Accent lifted toward paper, for rules and large numerals on ink backgrounds. */
    "--t-color-accent-on-ink": theme.colors.highlight ?? derived.accentOnInk,
    "--t-color-stone": derived.stone,
    "--t-font-heading": theme.fonts.heading ?? preset.fonts.heading,
    "--t-font-body": theme.fonts.body ?? preset.fonts.body,
    "--t-radius": preset.radius,
    "--t-heading-weight": String(preset.headingWeight),
    "--t-heading-case": preset.headingCase,
    "--t-section-space": preset.sectionSpace,
    "--t-heading-tracking": preset.headingTracking,
  };
}
