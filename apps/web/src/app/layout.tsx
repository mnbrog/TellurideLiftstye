import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { themeCssVars } from "@realtor/themes";
import { currentTenant } from "@/lib/current-tenant";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { tenant } = await currentTenant();
  if (!tenant) return { title: "Site not found", robots: { index: false } };
  const { config } = tenant;
  return {
    title: {
      default: `${config.name} | ${config.region.city} real estate`,
      template: `%s | ${config.name}`,
    },
    description: tenant.home.hero.subheading || undefined,
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { tenant, mode } = await currentTenant();
  const style = tenant ? (themeCssVars(tenant.config.theme) as CSSProperties) : undefined;
  return (
    <html
      lang="en"
      style={style}
      data-tenant={tenant?.config.slug}
      data-theme={tenant?.config.theme.preset}
      data-deploy-mode={mode}
    >
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
