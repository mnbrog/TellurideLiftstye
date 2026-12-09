import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { MiniMap } from "@/components/mini-map";
import { searchListings } from "@/lib/listings";
import { requireTenant } from "@/lib/require-tenant";

type Params = Promise<{ slug: string }>;

async function load(params: Params) {
  const tenant = await requireTenant();
  const { slug } = await params;
  const area = tenant.config.areas.find((a) => a.slug === slug);
  if (!area) notFound();
  return { tenant, area, guide: tenant.guides[slug] };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { area, guide } = await load(params);
  return { title: `${area.name} homes and area guide`, description: guide?.summary || undefined };
}

export default async function AreaPage({ params }: { params: Params }) {
  const { tenant, area, guide } = await load(params);
  const homes = searchListings(tenant, { area: area.slug }, "newest");
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <p className="text-sm">
        <Link href="/areas">← All areas</Link>
      </p>
      <h1 className="mt-4 font-heading text-4xl md:text-5xl">{area.name}</h1>
      {guide?.summary ? <p className="mt-4 max-w-2xl text-xl">{guide.summary}</p> : null}

      {guide?.body.length ? (
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="max-w-prose space-y-4 leading-relaxed">
            {guide.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <MiniMap
            listings={homes}
            center={tenant.config.map.center}
            label={`Map preview: ${homes.length} homes in ${area.name}.`}
            className="h-72"
          />
        </div>
      ) : null}

      <section aria-labelledby="homes-heading" className="mt-section">
        <div className="flex items-end justify-between gap-4">
          <h2 id="homes-heading" className="font-heading text-3xl">
            Homes for sale in {area.name}
          </h2>
          <Link href={`/search?area=${area.slug}`} className="shrink-0">
            Search with filters
          </Link>
        </div>
        {homes.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {homes.map((l) => (
              <ListingCard key={l.id} listing={l} config={tenant.config} />
            ))}
          </div>
        ) : (
          <p className="mt-6">
            Nothing for sale here right now. <Link href="/contact">Ask us to watch for one.</Link>
          </p>
        )}
      </section>
    </main>
  );
}
