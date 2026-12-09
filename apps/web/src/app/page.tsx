import { notFound } from "next/navigation";
import { HomePage } from "@/components/home-page";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { currentTenant } from "@/lib/current-tenant";

export default async function Page() {
  const { tenant } = await currentTenant();
  if (!tenant) notFound();
  return (
    <>
      <SiteHeader config={tenant.config} images={tenant.images} />
      <HomePage tenant={tenant} />
      <SiteFooter config={tenant.config} year={new Date().getFullYear()} images={tenant.images} />
    </>
  );
}
