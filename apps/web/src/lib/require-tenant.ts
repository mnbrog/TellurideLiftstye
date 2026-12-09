import "server-only";
import { notFound } from "next/navigation";
import { currentTenant } from "@/lib/current-tenant";
import type { Tenant } from "@/lib/tenant-types";

export async function requireTenant(): Promise<Tenant> {
  const { tenant } = await currentTenant();
  if (!tenant) notFound();
  return tenant;
}
