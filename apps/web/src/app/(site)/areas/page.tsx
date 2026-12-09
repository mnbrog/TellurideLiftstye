import type { Metadata } from "next";
import Link from "next/link";
import { tenantListings } from "@/lib/listings";
import { requireTenant } from "@/lib/require-tenant";

export const metadata: Metadata = { title: "Areas" };

export default async function AreasPage() {
  const tenant = await requireTenant();
  const { config, guides } = tenant;
  const counts: Record<string, number> = {};
  for (const l of tenantListings(tenant)) {
    if (l.status === "Active" && l.area) counts[l.area] = (counts[l.area] ?? 0) + 1;
  }
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="font-heading text-4xl">Areas</h1>
      <p className="mt-4 max-w-2xl text-lg">
        Where {config.name} works, from {config.areas[0]?.name} outward.
      </p>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {config.areas.map((a) => (
          <li key={a.slug}>
            <Link
              href={`/areas/${a.slug}`}
              className="block h-full rounded-theme border border-line bg-surface p-5 text-ink no-underline hover:border-accent"
            >
              <p className="font-heading text-2xl">{a.name}</p>
              {guides[a.slug]?.summary ? (
                <p className="mt-2 text-muted">{guides[a.slug]?.summary}</p>
              ) : null}
              <p className="mt-3 text-sm text-accent">
                {counts[a.slug] ? `${counts[a.slug]} for sale` : "See homes"}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
