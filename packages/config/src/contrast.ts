/** WCAG 2.x relative luminance and contrast ratio for #rrggbb colors. */

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** AA for body text. */
export const AA_TEXT = 4.5;

/** Mixes two #rrggbb colors in sRGB; `amount` is the share of `b` (0–1). */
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
 * Colors the themes derive from ink, accent and paper that carry text, so
 * check:realtor can test them. packages/themes uses the same formulas.
 */
export function derivedColors(colors: { ink: string; accent: string; paper: string }) {
  const { ink, accent, paper } = colors;
  return {
    /** Accent lifted toward paper, for labels on dark bands. */
    accentOnInk: mix(accent, paper, 0.45),
    /** Paper at 75% over ink: secondary text on dark bands. */
    paperMutedOnInk: mix(paper, ink, 0.25),
    /** Secondary text on the page. */
    muted: mix(ink, paper, 0.3),
    /** A deeper paper for alternating bands. */
    sunken: mix(paper, ink, 0.05),
    /** A deeper still paper for image placeholders and card backs. */
    stone: mix(paper, ink, 0.1),
  };
}
