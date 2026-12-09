import { NextResponse, type NextRequest } from "next/server";
import { resolveTenant, TENANT_COOKIE } from "@realtor/config";
import { TENANT_HEADER, TENANT_MODE_HEADER, tenantDomains } from "@/lib/tenant-routing";

/**
 * Maps each request's host to a tenant (see resolveTenant for the order) and
 * passes the slug to the app in a request header.
 */
export function proxy(request: NextRequest) {
  const result = resolveTenant({
    host: request.headers.get("host"),
    searchTenant: request.nextUrl.searchParams.get("tenant"),
    cookieTenant: request.cookies.get(TENANT_COOKIE)?.value,
    env: {
      TENANT_DEFAULT: process.env.TENANT_DEFAULT,
      TENANT_DOMAINS: process.env.TENANT_DOMAINS,
      TENANT_WILDCARD_DOMAINS: process.env.TENANT_WILDCARD_DOMAINS,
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
  // Remember a `?tenant=` choice so links on a preview keep the same realtor.
  if (result.slug && result.via === "query") {
    response.cookies.set(TENANT_COOKIE, result.slug, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
