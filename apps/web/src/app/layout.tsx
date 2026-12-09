import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { themeCssVars } from "@realtor/themes";
import { currentTenant } from "@/lib/current-tenant";
import { siteOrigin } from "@/lib/seo";
import { instrumentSans, inter, newsreader, newsreaderItalic } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { tenant } = await currentTenant();
  if (!tenant) return { title: "Site not found", robots: { index: false } };
  const { config } = tenant;
  return {
    metadataBase: new URL(await siteOrigin()),
    title: {
      default: `${config.name} | ${config.region.city} real estate`,
      template: `%s | ${config.name}`,
    },
    description: tenant.home.hero.subheading || undefined,
    openGraph: { siteName: config.name, type: "website", locale: "en_US" },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { tenant, mode } = await currentTenant();
  const style = tenant ? (themeCssVars(tenant.config.theme) as CSSProperties) : undefined;
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${newsreaderItalic.variable} ${instrumentSans.variable} ${inter.variable}`}
      style={style}
      data-tenant={tenant?.config.slug}
      data-theme={tenant?.config.theme.preset}
      data-deploy-mode={mode}
    >
      <body className="min-h-dvh bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
