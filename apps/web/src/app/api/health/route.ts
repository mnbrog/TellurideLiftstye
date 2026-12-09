import { currentTenant } from "@/lib/current-tenant";

/** Which tenant this host maps to, and how. Used by uptime checks and e2e. */
export async function GET() {
  const { tenant, mode } = await currentTenant();
  return Response.json(
    { ok: Boolean(tenant), tenant: tenant?.config.slug ?? null, mode },
    { status: tenant ? 200 : 404, headers: { "cache-control": "no-store" } },
  );
}
