import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { currentTenant } from "@/lib/current-tenant";
import { lastUpdated, usesSampleData } from "@/lib/listings";

/** Header and footer for every public page of a realtor's site. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { tenant } = await currentTenant();
  if (!tenant) notFound();
  return (
    <>
      <SiteHeader config={tenant.config} preview={usesSampleData(tenant)} />
      {children}
      <SiteFooter
        config={tenant.config}
        year={new Date().getFullYear()}
        updated={lastUpdated(tenant)}
      />
    </>
  );
}
