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
  teamSeedSchema,
  testimonialsSeedSchema,
  type AreasSeed,
  type TeamSeed,
  slugToEnvPrefix,
  tenantConfigSchema,
  themePresetNames,
  type CheckResult,
  type TenantConfigInput,
  type ThemePresetName,
} from "@realtor/config";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const defaultTenantsDir = path.join(repoRoot, "tenants");
export const TEMPLATE = "_template";

/** The seed files every realtor has, and their schemas. */
export const SEED_FILES = {
  "home.json": homeSeedSchema,
  "team.json": teamSeedSchema,
  "testimonials.json": testimonialsSeedSchema,
  "areas.json": areasSeedSchema,
} as const;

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
  };
  for (const [file, asJson] of [
    ["seed/home.json", true],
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

  // Every seed file must exist (the registry imports them) and match its schema.
  const seeds: Record<string, unknown> = {};
  for (const [file, schema] of Object.entries(SEED_FILES)) {
    const p = path.join(dir, "seed", file);
    if (!existsSync(p)) {
      result.errors.push(`Add seed/${file} (copy it from tenants/_template/seed).`);
      continue;
    }
    const text = await readFile(p, "utf8");
    if (/\{\{\s*\w+\s*\}\}/.test(text))
      result.errors.push(`seed/${file} still has {{placeholders}}.`);
    try {
      const parsed = schema.safeParse(JSON.parse(text));
      if (parsed.success) seeds[file] = parsed.data;
      else result.errors.push(...parsed.error.issues.map((i) => `${i.message} (seed/${file})`));
    } catch {
      result.errors.push(`seed/${file} isn't valid JSON.`);
    }
  }
  const areaSlugs = new Set(result.config?.areas.map((a) => a.slug) ?? []);
  const guides = (seeds["areas.json"] as AreasSeed | undefined)?.items ?? [];
  for (const g of guides) {
    if (result.config && !areaSlugs.has(g.slug)) {
      result.errors.push(
        `seed/areas.json has a guide for "${g.slug}", which isn't in config.ts areas.`,
      );
    }
  }
  const team = (seeds["team.json"] as TeamSeed | undefined) ?? [];
  const teamSlugs = team.map((m) => m.slug ?? slugify(m.name));
  const dupe = teamSlugs.find((t, i) => teamSlugs.indexOf(t) !== i);
  if (dupe) result.errors.push(`Two people in seed/team.json share the slug "${dupe}".`);
  const noBio = team.filter((m) => m.bio.length === 0).map((m) => m.name);
  if (noBio.length)
    result.beforeLaunch.push(`Add a bio for ${listInWords(noBio)} (seed/team.json).`);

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
