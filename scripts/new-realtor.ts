/**
 * pnpm new-realtor
 *
 * Asks a few plain questions (every one has a default), copies
 * tenants/_template to tenants/<slug>, adds the realtor's env var names to
 * .env.example, rebuilds the tenant registry and runs check:realtor.
 *
 * Non-interactive: pnpm new-realtor --yes --name "Ouray Demo Realty" --city Ouray --lng=-107.67 --lat=38.02
 * (write negative numbers with = so they are not read as options)
 */
import { createInterface } from "node:readline/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { themePresetNames, type ThemePresetName } from "@realtor/config";
import { buildRegistry } from "./build-tenant-registry.ts";
import {
  checkRealtor,
  createRealtor,
  printCheck,
  repoRoot,
  slugify,
  type NewRealtorAnswers,
} from "./lib/realtor.ts";

const { values } = parseArgs({
  options: {
    yes: { type: "boolean", short: "y" },
    name: { type: "string" },
    slug: { type: "string" },
    brokerage: { type: "string" },
    phone: { type: "string" },
    email: { type: "string" },
    city: { type: "string" },
    state: { type: "string" },
    areas: { type: "string" },
    theme: { type: "string" },
    ink: { type: "string" },
    accent: { type: "string" },
    paper: { type: "string" },
    mls: { type: "string" },
    domain: { type: "string" },
    lng: { type: "string" },
    lat: { type: "string" },
  },
});

const interactive = !values.yes && process.stdin.isTTY;
const rl = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null;

async function ask(question: string, given: string | undefined, fallback = ""): Promise<string> {
  if (given !== undefined) return given;
  if (!rl) return fallback;
  const hint = fallback ? ` (${fallback})` : "";
  const answer = (await rl.question(`${question}${hint}: `)).trim();
  return answer || fallback;
}

try {
  const name = await ask("Business name", values.name, "Sample Realty");
  const slug = await ask("Short name for folders and URLs", values.slug, slugify(name));
  const city = await ask("Main city", values.city, "");
  const answers: NewRealtorAnswers = {
    name,
    slug,
    city: city || undefined,
    state: await ask("State (two letters)", values.state, "CO"),
    brokerage: await ask("Brokerage", values.brokerage, ""),
    phone: await ask("Main phone", values.phone, ""),
    email: (await ask("Public email (optional)", values.email, "")) || undefined,
    areas: (await ask("Service areas, comma-separated", values.areas, city))
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    theme: (await ask(
      `Theme (${themePresetNames.join(" or ")})`,
      values.theme,
      "editorial",
    )) as ThemePresetName,
    ink: (await ask("Text color", values.ink, "")) || undefined,
    accent: (await ask("Accent color for links and buttons", values.accent, "")) || undefined,
    paper: values.paper,
    mlsName: (await ask("Which MLS", values.mls, "")) || undefined,
    domain: (await ask("Domain (optional)", values.domain, "")) || undefined,
    center: values.lng && values.lat ? [Number(values.lng), Number(values.lat)] : undefined,
    zoom: values.lng && values.lat ? 11 : undefined,
  };
  rl?.close();

  const { slug: made, config } = await createRealtor(answers, {
    envExamplePath: path.join(repoRoot, ".env.example"),
  });
  console.log(`\nCreated tenants/${made}/`);
  console.log(
    `Added ${config.mls.envPrefix}_RESO_* names to .env.example (empty means sample listings).\n`,
  );

  await buildRegistry();
  const result = await checkRealtor(made);
  printCheck(made, result);

  console.log(`\nNext: pnpm dev, then open http://${made}.localhost:3000`);
  console.log("The setup checklist is docs/NEW_REALTOR.md.");
  process.exitCode = result.errors.length ? 1 : 0;
} catch (err) {
  rl?.close();
  console.error(`✗ ${(err as Error).message}`);
  process.exitCode = 1;
}
