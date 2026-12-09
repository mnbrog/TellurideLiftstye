import { NextResponse, type NextRequest } from "next/server";
import { resolveTenant } from "@realtor/config";
import { TENANT_HEADER, TENANT_MODE_HEADER, tenantDomains } from "@/lib/tenant-routing";

/**
 * Maps each request's host to a tenant (see resolveTenant for the order) and
 * passes the slug to the app in a request header.
 */
export function proxy(request: NextRequest) {
  const result = resolveTenant({
    host: request.headers.get("host"),
    searchTenant: request.nextUrl.searchParams.get("tenant"),
    env: {
      TENANT_DEFAULT: process.env.TENANT_DEFAULT,
      TENANT_DOMAINS: process.env.TENANT_DOMAINS,
      NODE_ENV: process.env.NODE_ENV,
    },
    tenants: tenantDomains,
  });

  const headers = new Headers(request.headers);
  headers.delete(TENANT_HEADER);
  headers.set(TENANT_MODE_HEADER, result.mode);
  if (result.slug) headers.set(TENANT_HEADER, result.slug);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
