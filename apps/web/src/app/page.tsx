import { HomePage } from "@/components/home-page";
import { SiteShell } from "@/components/site-shell";
import { requireTenant } from "@/lib/current-tenant";

export default async function Page() {
  const tenant = await requireTenant();
  return (
    <SiteShell tenant={tenant} overlay>
      <HomePage tenant={tenant} />
    </SiteShell>
  );
}
