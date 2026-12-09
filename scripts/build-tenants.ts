/**
 * pnpm build:tenants — writes the tenant registry. A separate entry file, so
 * no "am I the main module?" check is needed (that check broke on Windows).
 */
import { buildRegistry } from "./build-tenant-registry.ts";

try {
  const slugs = await buildRegistry();
  console.log(`Tenant registry: ${slugs.join(", ") || "(none)"}`);
} catch (err) {
  console.error(`✗ ${(err as Error).message}`);
  process.exitCode = 1;
}
