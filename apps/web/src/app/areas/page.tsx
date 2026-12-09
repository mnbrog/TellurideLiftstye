import type { Metadata } from "next";
import { AreaCard } from "@/components/areas/area-card";
import { JsonLd } from "@/components/json-ld";
import { ContactBand, PaperHero, PhotoHero } from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { Container } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { listingSource } from "@/lib/listings";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { placeJsonLd } from "@/lib/structured-data";
import { featuredAreas, getPhoto, listAreas } from "@/lib/tenant-model";
import type { Tenant } from "@/lib/tenant-types";

function intro(tenant: Tenant) {
  return (
    tenant.pages?.areas ?? {
      eyebrow: "Areas",
      title: `Neighborhoods around ${tenant.config.region.city}`,
      lede: `What it's like to live in each part of ${tenant.config.region.city} and nearby, and the homes for sale there now.`,
      hero: undefined,
    }
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await requireTenant();
  const page = intro(tenant);
  return pageMetadata(tenant, {
    title: page.title,
    description: page.lede,
    path: "/areas",
    image: getPhoto(tenant, page.hero)?.image,
  });
}

export default async function AreasPage() {
  const tenant = await requireTenant();
  const page = intro(tenant);
  const hero = getPhoto(tenant, page.hero);
  const source = listingSource(tenant);
  const count = (slug: string) => source.search({ area: slug }).total;
  const areas = listAreas(tenant);
  // The home page's featured areas lead, larger; the rest follow in config order.
  const featured = featuredAreas(tenant).slice(0, 2);
  const rest = areas.filter((a) => !featured.includes(a));
  const origin = await siteOrigin();

  return (
    <SiteShell tenant={tenant} overlay={Boolean(hero)}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: areas.map((a, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: placeJsonLd(a, tenant.config, origin),
          })),
        }}
      />
      {hero ? (
        <PhotoHero photo={hero} eyebrow={page.eyebrow} title={page.title} lede={page.lede} short />
      ) : (
        <PaperHero
          seed={`${tenant.config.slug}-areas`}
          eyebrow={page.eyebrow}
          title={page.title}
          lede={page.lede}
        />
      )}

      <Container className="pt-section">
        <h2 className="sr-only">All areas</h2>
        {featured.length ? (
          <ul className="grid gap-6 md:grid-cols-2 md:gap-8">
            {featured.map((a) => (
              <li key={a.slug} className="reveal">
                <AreaCard
                  tenant={tenant}
                  area={a}
                  homes={count(a.slug)}
                  large
                  sizes="(min-width: 768px) 46vw, 100vw"
                />
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 md:mt-8 md:gap-8 lg:grid-cols-3">
          {rest.map((a) => (
            <li key={a.slug} className="reveal">
              <AreaCard tenant={tenant} area={a} homes={count(a.slug)} />
            </li>
          ))}
        </ul>
      </Container>

      <ContactBand
        config={tenant.config}
        slug={tenant.config.slug}
        title="Not sure where fits?"
        body="Tell us how you'll use the home and what matters day to day. We'll suggest the two or three places worth seeing first."
      />
    </SiteShell>
  );
}
