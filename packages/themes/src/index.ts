import type { TenantConfig, ThemePresetName } from "@realtor/config";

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
}

const serifStack = 'Newsreader, "Iowan Old Style", "Palatino Linotype", Georgia, serif';
const sansStack =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const presets: Record<ThemePresetName, ThemePreset> = {
  editorial: {
    name: "editorial",
    label: "Editorial",
    description: "Big photography, generous white space, a serif for headings.",
    fonts: { heading: serifStack, body: sansStack },
    radius: "2px",
    hero: "full-bleed",
    headingCase: "none",
    headingWeight: 400,
    sectionSpace: "6rem",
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
    sectionSpace: "4.5rem",
  },
};

export function getPreset(name: ThemePresetName): ThemePreset {
  return presets[name];
}

/** Mixes two #rrggbb colors; `amount` is the share of `b` (0–1). */
export function mix(a: string, b: string, amount: number): string {
  const pa = Number.parseInt(a.slice(1), 16);
  const pb = Number.parseInt(b.slice(1), 16);
  const ch = (n: number, shift: number) => (n >> shift) & 0xff;
  const out = [16, 8, 0].map((s) =>
    Math.round(ch(pa, s) * (1 - amount) + ch(pb, s) * amount)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${out.join("")}`;
}

/**
 * CSS custom properties for a tenant: the preset's tokens, then the tenant's
 * colors and fonts on top. Values come from validated config only.
 */
export function themeCssVars(theme: TenantConfig["theme"]): Record<string, string> {
  const preset = getPreset(theme.preset);
  const { ink, accent, paper } = theme.colors;
  return {
    "--t-color-ink": ink,
    "--t-color-accent": accent,
    "--t-color-paper": paper,
    "--t-color-muted": mix(ink, paper, 0.35),
    "--t-color-line": mix(ink, paper, 0.85),
    "--t-color-surface": mix(paper, "#ffffff", 0.6),
    "--t-font-heading": theme.fonts.heading ?? preset.fonts.heading,
    "--t-font-body": theme.fonts.body ?? preset.fonts.body,
    "--t-radius": preset.radius,
    "--t-heading-weight": String(preset.headingWeight),
    "--t-heading-case": preset.headingCase,
    "--t-section-space": preset.sectionSpace,
  };
}
