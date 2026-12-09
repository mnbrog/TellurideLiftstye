import "server-only";
import type { Metadata } from "next";
import type { StaticImageData } from "next/image";
import { headers } from "next/headers";
import type { Tenant } from "@/lib/tenant-types";

/**
 * The origin of the current request (https://example.com). In shared mode one
 * deployment serves many hosts, so URLs come from the request, not from config.
 */
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000")
    .split(",")[0]!
    .trim();
  const local = /^(localhost|127\.|\[::1\]|[\w-]+\.localhost)(:\d+)?$/.test(host);
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}

/** Title, description, canonical URL and Open Graph for one page. */
export function pageMetadata(
  tenant: Tenant,
  {
    title,
    description,
    path,
    image,
    noindex = false,
  }: {
    title: string;
    description: string;
    path: string;
    image?: StaticImageData | string;
    noindex?: boolean;
  },
): Metadata {
  const url = typeof image === "string" ? image : image?.src;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | ${tenant.config.name}`,
      description,
      url: path,
      siteName: tenant.config.name,
      type: "website",
      locale: "en_US",
      ...(url ? { images: [{ url }] } : {}),
    },
    twitter: { card: url ? "summary_large_image" : "summary", title, description },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
