import { HomePage } from "@/components/home-page";
import { searchListings, tenantListings } from "@/lib/listings";
import { requireTenant } from "@/lib/require-tenant";

export default async function Page() {
  const tenant = await requireTenant();
  const featured = searchListings(tenant, {}, "newest").slice(0, 6);
  const areaCounts: Record<string, number> = {};
  for (const l of tenantListings(tenant)) {
    if (l.status === "Active" && l.area) areaCounts[l.area] = (areaCounts[l.area] ?? 0) + 1;
  }
  return <HomePage tenant={tenant} featured={featured} areaCounts={areaCounts} />;
}
