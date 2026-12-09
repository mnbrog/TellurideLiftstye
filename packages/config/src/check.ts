import { tenantConfigSchema, type TenantConfig } from "./schema.ts";
import { AA_TEXT, contrastRatio, derivedColors } from "./contrast.ts";
import { mlsCredentialState } from "./env.ts";

export interface CheckResult {
  /** Must be fixed before the site can build. */
  errors: string[];
  /** Works today, but should be done before launch. */
  beforeLaunch: string[];
  config?: TenantConfig;
}

function pathLabel(path: PropertyKey[]): string {
  return path.map((p) => (typeof p === "number" ? `[${p}]` : String(p))).join(".");
}

/**
 * Validates a tenant config and lists what's left before launch, in plain
 * words. `folderSlug` is the folder name, which must match `config.slug`.
 */
export function checkTenantConfig(
  raw: unknown,
  opts: { folderSlug: string; env?: Record<string, string | undefined> },
): CheckResult {
  const errors: string[] = [];
  const beforeLaunch: string[] = [];

  const unfilled = JSON.stringify(raw ?? {}).match(/\{\{\s*\w+\s*\}\}/g);
  if (unfilled) {
    errors.push(
      `Fill in the template placeholders left in config.ts: ${[...new Set(unfilled)].join(", ")}`,
    );
  }

  const parsed = tenantConfigSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const where = pathLabel(issue.path);
      errors.push(where ? `${issue.message} (${where})` : issue.message);
    }
    return { errors, beforeLaunch };
  }
  const config = parsed.data;

  if (config.slug !== opts.folderSlug) {
    errors.push(
      `The slug in config.ts is "${config.slug}" but the folder is "${opts.folderSlug}". Make them match.`,
    );
  }

  const { ink, accent, paper } = config.theme.colors;
  const d = derivedColors(config.theme.colors);
  const pairs: Array<[string, string, string]> = [
    ["Text (ink) on the page background (paper)", ink, paper],
    ["Links and buttons (accent) on the page background (paper)", accent, paper],
    ["Button text (paper) on buttons (accent)", paper, accent],
    // The theme derives these from the three colors above.
    ["Secondary text (a mix of ink and paper) on the page background", d.muted, paper],
    ["Secondary text on the shaded bands", d.muted, d.sunken],
    ["Labels (accent) on the shaded bands", accent, d.sunken],
    [
      "Labels on dark bands (the highlight color) on ink",
      config.theme.colors.highlight ?? d.accentOnInk,
      ink,
    ],
    ["Small text on dark bands (paper at 75%) on ink", d.paperMutedOnInk, ink],
  ];
  for (const [label, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    if (ratio < AA_TEXT) {
      errors.push(
        `${label} is too low in contrast: ${ratio.toFixed(2)}:1, needs ${AA_TEXT}:1. Darken or lighten one of them.`,
      );
    }
  }

  const areaSlugs = config.areas.map((a) => a.slug);
  const dupes = areaSlugs.filter((s, i) => areaSlugs.indexOf(s) !== i);
  if (dupes.length)
    errors.push(`These area slugs are used twice: ${[...new Set(dupes)].join(", ")}`);

  const mls = mlsCredentialState(config.mls.envPrefix, opts.env ?? {});
  if (mls.state === "sample") {
    beforeLaunch.push(
      `Listings are sample data. Set ${config.mls.envPrefix}_RESO_BASE_URL plus a token or OAuth client for live listings from ${config.mls.name}.`,
    );
  } else if (mls.state === "incomplete") {
    errors.push(`MLS credentials are half set. Also set: ${mls.missing.join(", ")}`);
  }
  if (!config.idx.confirmedWithMls) {
    beforeLaunch.push(
      `Get the IDX disclaimer confirmed in writing by ${config.mls.name}, then set idx.confirmedWithMls to true.`,
    );
  }
  if (config.domains.length === 0) beforeLaunch.push("Add the realtor's domain to `domains`.");
  if (!config.logo) beforeLaunch.push("Add a logo (logo.src and logo.alt).");
  if (!config.contact.email) beforeLaunch.push("Add a public contact email.");
  if (!config.brokerage.office) beforeLaunch.push("Add the brokerage office address.");
  else if (!config.brokerage.office.location)
    beforeLaunch.push(
      "Add the office's map position (brokerage.office.location, [longitude, latitude]) so About and Contact can show a map.",
    );

  return { errors, beforeLaunch, config };
}
