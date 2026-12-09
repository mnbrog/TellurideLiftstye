import { ViewTransition, type ReactNode } from "react";
import type { Tenant } from "@/lib/tenant-types";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { JsonLd } from "@/components/json-ld";
import { siteOrigin } from "@/lib/seo";
import { agentJsonLd } from "@/lib/structured-data";

/**
 * Header, main and footer for every public page. `overlay` is for pages that
 * open with a full-bleed photo: the header starts transparent over it.
 * The main content crossfades between pages (React <ViewTransition>; browsers
 * without the View Transitions API, and reduced motion, get a plain cut).
 */
export async function SiteShell({
  tenant,
  overlay = false,
  children,
}: {
  tenant: Tenant;
  overlay?: boolean;
  children: ReactNode;
}) {
  const origin = await siteOrigin();
  return (
    <>
      <JsonLd data={agentJsonLd(tenant.config, origin, tenant.images?.logoLockup?.src)} />
      <SiteHeader config={tenant.config} images={tenant.images} overlay={overlay} />
      <ViewTransition default="page-fade">
        <main id="main" tabIndex={-1} className={overlay ? undefined : "pt-16 lg:pt-20"}>
          {children}
        </main>
      </ViewTransition>
      <SiteFooter config={tenant.config} year={new Date().getFullYear()} images={tenant.images} />
    </>
  );
}
