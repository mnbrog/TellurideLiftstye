import { existsSync } from "node:fs";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { format } from "prettier";
import {
  SLUG_PATTERN,
  checkTenantConfig,
  areasSeedSchema,
  homeSeedSchema,
  pagesSeedSchema,
  photosSeedSchema,
  teamSeedSchema,
  slugToEnvPrefix,
  tenantConfigSchema,
  themePresetNames,
  type AreaGuideSeed,
  type CheckResult,
  type HomeSeed,
  type PagesSeed,
  type PhotoSeed,
  type TeamSeed,
  type TenantConfig,
  type TenantConfigInput,
  type ThemePresetName,
} from "@realtor/config";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const defaultTenantsDir = path.join(repoRoot, "tenants");
export const TEMPLATE = "_template";

/** Tenant folders: every folder in tenants/ with a config.ts, except `_` and `.` folders. */
export async function listTenantSlugs(tenantsDir = defaultTenantsDir): Promise<string[]> {
  const entries = await readdir(tenantsDir, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("_") && !e.name.startsWith("."))
    .filter((e) => existsSync(path.join(tenantsDir, e.name, "config.ts")))
    .map((e) => e.name)
    .sort();
}

export async function loadTenantConfig(dir: string): Promise<unknown> {
  const url = pathToFileURL(path.join(dir, "config.ts")).href;
  const mod = (await import(url)) as { default?: unknown };
  return mod.default;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "A", "A and B", "A, B and C". */
export function listInWords(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export interface NewRealtorAnswers {
  name: string;
  slug?: string;
  brokerage?: string;
  phone?: string;
  email?: string;
  city?: string;
  state?: string;
  timezone?: string;
  areas?: string[];
  theme?: ThemePresetName;
  ink?: string;
  accent?: string;
  paper?: string;
  mlsName?: string;
  domain?: string;
  center?: [number, number];
  zoom?: number;
}

/** Merges answers into the template config. Empty answers keep the template's value. */
export function buildConfig(template: TenantConfigInput, a: NewRealtorAnswers): TenantConfigInput {
  const slug = a.slug || slugify(a.name);
  const city = a.city || template.region.city;
  const areas = a.areas?.length ? a.areas : [city];
  return {
    ...structuredClone(template),
    slug,
    name: a.name,
    brokerage: { ...template.brokerage, name: a.brokerage || template.brokerage.name },
    contact: {
      phone: a.phone || template.contact.phone,
      ...(a.email ? { email: a.email } : {}),
    },
    region: {
      city,
      state: (a.state || template.region.state).toUpperCase(),
      timezone: a.timezone || template.region.timezone,
    },
    areas: areas.map((name) => ({ slug: slugify(name), name })),
    theme: {
      preset: a.theme || template.theme.preset,
      colors: {
        ink: a.ink || template.theme.colors.ink,
        accent: a.accent || template.theme.colors.accent,
        paper: a.paper || template.theme.colors.paper,
      },
      fonts: {},
    },
    domains: a.domain
      ? [
          a.domain
            .toLowerCase()
            .replace(/^https?:\/\//, "")
            .replace(/\/.*$/, ""),
        ]
      : [],
    mls: { name: a.mlsName || template.mls.name, envPrefix: slugToEnvPrefix(slug) },
    compliance: {
      ...template.compliance,
      leadConsent: template.compliance.leadConsent.replaceAll(template.name, a.name),
    },
    map: {
      center: a.center ?? template.map.center,
      zoom: a.zoom ?? template.map.zoom,
    },
  };
}

function fillTokens(text: string, values: Record<string, string>, asJson: boolean): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key: string) => {
    const v = values[key];
    if (v === undefined) return whole;
    return asJson ? JSON.stringify(v).slice(1, -1) : v;
  });
}

export async function renderConfigFile(config: TenantConfigInput): Promise<string> {
  const source = `import type { TenantConfigInput } from "@realtor/config";

// Made by \`pnpm new-realtor\`. Edit freely, then run \`pnpm check:realtor ${config.slug}\`.
const config = ${JSON.stringify(config, null, 2)} satisfies TenantConfigInput;

export default config;
`;
  return format(source, { parser: "typescript", printWidth: 100 });
}

export function envExampleBlock(config: TenantConfigInput): string {
  const p = config.mls.envPrefix;
  return `
# --- ${config.name} (${config.slug}): ${config.mls.name} ---
# Leave empty to run on sample listings. Either a fixed token, or OAuth2 client credentials.
${p}_RESO_BASE_URL=
${p}_RESO_ACCESS_TOKEN=
${p}_RESO_TOKEN_URL=
${p}_RESO_CLIENT_ID=
${p}_RESO_CLIENT_SECRET=
`;
}

export interface CreateOptions {
  tenantsDir?: string;
  /** Appends the realtor's env var names here when given and not already present. */
  envExamplePath?: string;
}

export async function createRealtor(
  answers: NewRealtorAnswers,
  opts: CreateOptions = {},
): Promise<{ slug: string; dir: string; config: TenantConfigInput }> {
  const tenantsDir = opts.tenantsDir ?? defaultTenantsDir;
  const templateDir = path.join(defaultTenantsDir, TEMPLATE);
  if (!answers.name?.trim()) throw new Error("A business name is required.");
  if (answers.center && answers.center.some((n) => !Number.isFinite(n))) {
    throw new Error("The map center needs two numbers: --lng=<longitude> --lat=<latitude>.");
  }
  if (answers.theme && !themePresetNames.includes(answers.theme)) {
    throw new Error(`Theme must be one of: ${themePresetNames.join(", ")}`);
  }

  const template = tenantConfigSchema.parse(
    await loadTenantConfig(templateDir),
  ) as TenantConfigInput;
  const config = buildConfig(template, answers);
  if (!SLUG_PATTERN.test(config.slug)) throw new Error(`"${config.slug}" isn't a usable slug.`);
  if (config.slug.startsWith("_")) throw new Error("Slugs can't start with _.");

  const dir = path.join(tenantsDir, config.slug);
  if (existsSync(dir))
    throw new Error(`tenants/${config.slug} already exists. Pick another name or slug.`);

  await mkdir(tenantsDir, { recursive: true });
  await cp(templateDir, dir, { recursive: true });
  await writeFile(path.join(dir, "config.ts"), await renderConfigFile(config));

  const tokens: Record<string, string> = {
    name: config.name,
    city: config.region.city,
    areaList: listInWords(config.areas.map((a) => a.name)),
    mlsName: config.mls.name,
    state: config.region.state,
  };
  for (const [file, asJson] of [
    ["seed/home.json", true],
    ["seed/pages.json", true],
    ["compliance.md", false],
  ] as const) {
    const p = path.join(dir, file);
    await writeFile(p, fillTokens(await readFile(p, "utf8"), tokens, asJson));
  }
  // The template's README describes the template, not this realtor.
  await writeFile(
    path.join(dir, "README.md"),
    `# ${config.name}\n\nMade from \`tenants/_template\` by \`pnpm new-realtor\`. See that folder's README for what each file holds.\n`,
  );

  if (opts.envExamplePath) {
    const current = existsSync(opts.envExamplePath)
      ? await readFile(opts.envExamplePath, "utf8")
      : "";
    if (!current.includes(`${config.mls.envPrefix}_RESO_BASE_URL=`)) {
      await writeFile(opts.envExamplePath, current.trimEnd() + "\n" + envExampleBlock(config));
    }
  }

  return { slug: config.slug, dir, config };
}

/** check:realtor for one tenant folder: config, seed and the files every realtor needs. */
export async function checkRealtor(
  slug: string,
  opts: { tenantsDir?: string; env?: Record<string, string | undefined> } = {},
): Promise<CheckResult> {
  const tenantsDir = opts.tenantsDir ?? defaultTenantsDir;
  const dir = path.join(tenantsDir, slug);
  if (!existsSync(path.join(dir, "config.ts"))) {
    return {
      errors: [`There's no tenants/${slug}/config.ts. Run \`pnpm new-realtor\` first.`],
      beforeLaunch: [],
    };
  }

  let raw: unknown;
  try {
    raw = await loadTenantConfig(dir);
  } catch (err) {
    return {
      errors: [`config.ts couldn't be loaded: ${(err as Error).message}`],
      beforeLaunch: [],
    };
  }
  const result = checkTenantConfig(raw, { folderSlug: slug, env: opts.env ?? process.env });

  const seeds = await readSeeds(dir, result.errors);
  if (seeds && result.config) crossCheckSeeds(result.config, seeds, dir, result);

  for (const file of logoFiles(result.config)) {
    if (!existsSync(path.join(dir, file))) {
      result.errors.push(
        `The logo file ${file} isn't in tenants/${slug}/. Add it or fix the path.`,
      );
    }
  }

  const compliancePath = path.join(dir, "compliance.md");
  if (!existsSync(compliancePath)) {
    result.beforeLaunch.push(
      "Add compliance.md with the MLS's rules (copy it from tenants/_template).",
    );
  } else {
    const open = (await readFile(compliancePath, "utf8")).match(/^- \[ \]/gm)?.length ?? 0;
    if (open)
      result.beforeLaunch.push(
        `compliance.md has ${open} MLS rule${open === 1 ? "" : "s"} still to confirm.`,
      );
  }

  return result;
}

/** The logo files a config points at, relative to its tenant folder. */
export function logoFiles(config: TenantConfig | undefined): string[] {
  const logo = config?.logo;
  if (!logo) return [];
  return [logo.src, logo.onDark?.src, logo.lockup?.src].filter((f): f is string => !!f);
}

/** The seed files every realtor has, in tenants/<slug>/seed/<name>.json. */
export const SEED_FILES = ["home", "team", "areas", "pages", "photos"] as const;
export type SeedName = (typeof SEED_FILES)[number];

const seedSchemas = {
  home: homeSeedSchema,
  team: teamSeedSchema,
  areas: areasSeedSchema,
  pages: pagesSeedSchema,
  photos: photosSeedSchema,
} as const;

interface Seeds {
  home: HomeSeed;
  team: TeamSeed;
  areas: AreaGuideSeed[];
  pages: PagesSeed;
  photos: PhotoSeed[];
}

/** Reads and validates every seed file. Returns undefined when any is missing or invalid. */
async function readSeeds(dir: string, errors: string[]): Promise<Seeds | undefined> {
  const out: Partial<Record<SeedName, unknown>> = {};
  let ok = true;
  for (const name of SEED_FILES) {
    const file = `seed/${name}.json`;
    const p = path.join(dir, file);
    if (!existsSync(p)) {
      errors.push(`Add ${file} (copy it from tenants/_template/seed).`);
      ok = false;
      continue;
    }
    const text = await readFile(p, "utf8");
    if (/\{\{\s*\w+\s*\}\}/.test(text)) {
      errors.push(`${file} still has {{placeholders}}.`);
      ok = false;
    }
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      errors.push(`${file} isn't valid JSON.`);
      ok = false;
      continue;
    }
    const parsed = seedSchemas[name].safeParse(json);
    if (!parsed.success) {
      errors.push(...parsed.error.issues.map((i) => `${i.message} (${file})`));
      ok = false;
    } else out[name] = parsed.data;
  }
  return ok ? (out as Seeds) : undefined;
}

/** Checks that seed files point at things that exist: photos, photo files and areas. */
function crossCheckSeeds(config: TenantConfig, seeds: Seeds, dir: string, result: CheckResult) {
  const photoIds = new Set<string>();
  for (const photo of seeds.photos) {
    if (photoIds.has(photo.id))
      result.errors.push(`The photo id "${photo.id}" is used twice in seed/photos.json.`);
    photoIds.add(photo.id);
    if (!existsSync(path.join(dir, photo.file))) {
      result.errors.push(
        `The photo file ${photo.file} isn't in tenants/${config.slug}/. Add it or fix the path.`,
      );
    }
  }
  const needPhoto = (id: string | undefined, where: string) => {
    if (id && !photoIds.has(id)) {
      result.errors.push(`${where} uses the photo "${id}", which isn't in seed/photos.json.`);
    }
  };
  needPhoto(seeds.home.hero.photo, "seed/home.json (hero)");
  needPhoto(seeds.home.storyPhoto, "seed/home.json (storyPhoto)");
  seeds.team.forEach((p) => needPhoto(p.photo, `seed/team.json (${p.name})`));
  for (const key of Object.keys(seeds.pages) as Array<keyof Seeds["pages"]>) {
    needPhoto(seeds.pages[key]?.hero, `seed/pages.json (${key})`);
  }

  const areaSlugs = new Set(config.areas.map((a) => a.slug));
  for (const guide of seeds.areas) {
    if (!areaSlugs.has(guide.slug)) {
      result.errors.push(
        `seed/areas.json has a guide for "${guide.slug}", which isn't an area in config.ts.`,
      );
    }
    needPhoto(guide.hero, `seed/areas.json (${guide.slug})`);
    guide.gallery.forEach((id) => needPhoto(id, `seed/areas.json (${guide.slug} gallery)`));
  }
  for (const slug of seeds.home.featuredAreas) {
    if (!areaSlugs.has(slug)) {
      result.errors.push(`seed/home.json features the area "${slug}", which isn't in config.ts.`);
    }
  }
  const guided = new Set(seeds.areas.map((g) => g.slug));
  const missing = config.areas.filter((a) => !guided.has(a.slug)).map((a) => a.name);
  if (missing.length) {
    result.beforeLaunch.push(`Write area guides in seed/areas.json for: ${missing.join(", ")}.`);
  }
  const noPhoto = seeds.areas.filter((g) => !g.hero).map((g) => g.slug);
  if (noPhoto.length) {
    result.beforeLaunch.push(`Add a hero photo to these area guides: ${noPhoto.join(", ")}.`);
  }
}

export function printCheck(slug: string, r: CheckResult): void {
  const name = r.config?.name ?? slug;
  if (r.errors.length === 0) console.log(`✓ ${name} (${slug}) is valid.`);
  else {
    console.log(
      `✗ ${name} (${slug}) has ${r.errors.length} problem${r.errors.length === 1 ? "" : "s"} to fix:`,
    );
    for (const e of r.errors) console.log(`  - ${e}`);
  }
  if (r.beforeLaunch.length) {
    console.log("  Before launch:");
    for (const t of r.beforeLaunch) console.log(`  - ${t}`);
  }
}
