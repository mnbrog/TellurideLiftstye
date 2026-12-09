import { NextResponse, type NextRequest } from "next/server";
import { resolveTenant } from "@realtor/config";
import { TENANT_HEADER, TENANT_MODE_HEADER, tenantDomains } from "@/lib/tenant-routing";

const DEV_TENANT_COOKIE = "dev-tenant";

/**
 * Maps each request's host to a tenant (see resolveTenant for the order) and
 * passes the slug to the app in a request header.
 */
export function proxy(request: NextRequest) {
  const result = resolveTenant({
    host: request.headers.get("host"),
    searchTenant: request.nextUrl.searchParams.get("tenant"),
    cookieTenant: request.cookies.get(DEV_TENANT_COOKIE)?.value,
    env: {
      TENANT_DEFAULT: process.env.TENANT_DEFAULT,
      TENANT_DOMAINS: process.env.TENANT_DOMAINS,
      TENANT_WILDCARD_DOMAINS: process.env.TENANT_WILDCARD_DOMAINS,
      TENANT_FALLBACK: process.env.TENANT_FALLBACK,
      NODE_ENV: process.env.NODE_ENV,
      VERCEL_ENV: process.env.VERCEL_ENV,
    },
    tenants: tenantDomains,
  });

  const headers = new Headers(request.headers);
  headers.delete(TENANT_HEADER);
  headers.set(TENANT_MODE_HEADER, result.mode);
  if (result.slug) headers.set(TENANT_HEADER, result.slug);

  const response = NextResponse.next({ request: { headers } });
  // Remember a `?tenant=` pick (local work and Vercel previews), so links keep the tenant.
  if (result.slug && "via" in result && result.via === "query") {
    response.cookies.set(DEV_TENANT_COOKIE, result.slug, { path: "/", sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
