import { tenantSwitchingAllowed } from "@realtor/config";
import { listTenants } from "@/lib/tenants";

/**
 * Shown when no tenant matches the host, or a page doesn't exist. Outside
 * production, and on Vercel previews, it lists every realtor, to help setup.
 */
export default function NotFound() {
  const showTenants = tenantSwitchingAllowed({
    NODE_ENV: process.env.NODE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
  });
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <h1 className="text-3xl">Page not found</h1>
      <p className="mt-4">There&apos;s nothing at this address.</p>
      {showTenants ? (
        <>
          <p className="mt-8">Sites on this server:</p>
          <ul className="mt-2 list-disc pl-6">
            {listTenants().map(({ config }) => (
              <li key={config.slug}>
                <a href={`/?tenant=${config.slug}`}>{config.name}</a>
                {process.env.VERCEL ? null : <> ({config.slug}.localhost)</>}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
