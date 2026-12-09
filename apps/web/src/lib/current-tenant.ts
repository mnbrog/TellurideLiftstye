import "server-only";
import { headers } from "next/headers";
import { TENANT_HEADER, TENANT_MODE_HEADER } from "@/lib/tenant-routing";
import { getTenant, type Tenant } from "@/lib/tenants";

export async function currentTenant(): Promise<{ tenant: Tenant | undefined; mode: string }> {
  const h = await headers();
  return { tenant: getTenant(h.get(TENANT_HEADER)), mode: h.get(TENANT_MODE_HEADER) ?? "shared" };
}
