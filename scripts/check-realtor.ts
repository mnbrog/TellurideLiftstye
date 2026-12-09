/**
 * pnpm check:realtor [slug ...]
 *
 * Validates each realtor's config and seed with plain messages, checks color
 * contrast and MLS env vars, and lists what's left before launch. With no
 * slug it checks every realtor. Exits non-zero if anything must be fixed.
 * (Live MLS credential and field-coverage checks join in M1.)
 */
import { checkRealtor, listTenantSlugs, printCheck } from "./lib/realtor.ts";

const requested = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const slugs = requested.length ? requested : await listTenantSlugs();

let failed = 0;
for (const slug of slugs) {
  const result = await checkRealtor(slug);
  printCheck(slug, result);
  if (result.errors.length) failed++;
}
if (failed) {
  console.error(`\n${failed} realtor${failed === 1 ? "" : "s"} need fixes.`);
  process.exitCode = 1;
}
