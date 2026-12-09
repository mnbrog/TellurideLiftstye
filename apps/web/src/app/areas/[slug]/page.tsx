import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaCard } from "@/components/areas/area-card";
import { JsonLd } from "@/components/json-ld";
import { ListingCard } from "@/components/listing/listing-card";
import { ContactBand, PaperHero, PhotoHero } from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { Photo, PhotoCredit } from "@/components/ui/photo";
import { Arrow, ButtonLink, Container, Eyebrow, cx } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { compactPrice, formatNumber, fullPrice } from "@/lib/format";
import { formatUpdated } from "@/lib/listing-format";
import { listingSource } from "@/lib/listings";
import { marketSnapshot } from "@/lib/market";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { placeJsonLd } from "@/lib/structured-data";
import { getArea, getPhoto, listAreas, nearbyAreas } from "@/lib/tenant-model";

type Props = { params: Promise<{ slug: string }> };

async function load(params: Props["params"]) {
  const tenant = await requireTenant();
  const { slug } = await params;
  const area = getArea(tenant, slug) ?? listAreas(tenant).find((a) => a.slug === slug);
  if (!area) notFound();
  return { tenant, area };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, area } = await load(params);
  return pageMetadata(tenant, {
    title: `${area.name}: area guide and homes for sale`,
    description:
      area.guide?.summary ||
      `What it's like to live in ${area.name}, and the homes for sale there now.`,
    path: `/areas/${area.slug}`,
    image: getPhoto(tenant, area.guide?.hero)?.image,
  });
}

export default async function AreaPage({ params }: Props) {
  const { tenant, area } = await load(params);
  const { config } = tenant;
  const guide = area.guide;
  const hero = getPhoto(tenant, guide?.hero);
  const gallery = (guide?.gallery ?? [])
    .map((id) => getPhoto(tenant, id))
    .filter((p) => p !== undefined);
  const source = listingSource(tenant);
  const all = source.search({ area: area.slug }, "newest", { perPage: 1000 });
  const snapshot = marketSnapshot(all.listings);
  // Homes with photos lead the row.
  const homes = [...all.listings]
    .sort((x, y) => Number(y.photos.length > 0) - Number(x.photos.length > 0))
    .slice(0, 6);
  const nearby = nearbyAreas(tenant, area.slug, 3);
  const origin = await siteOrigin();
  const [firstPara, ...moreParas] = guide?.body ?? [];

  const facts = [
    ...(area.elevationFt
      ? [{ label: "Elevation", value: `${formatNumber(area.elevationFt)} ft` }]
      : []),
    ...(guide?.facts ?? []),
  ];

  return (
    <SiteShell tenant={tenant} overlay={Boolean(hero)}>
      <JsonLd data={placeJsonLd(area, config, origin)} />
      {hero ? (
        <PhotoHero photo={hero} eyebrow="Area guide" title={area.name} lede={guide?.tagline} />
      ) : (
        <PaperHero seed={area.slug} eyebrow="Area guide" title={area.name} lede={guide?.tagline} />
      )}

      {/* Overview */}
      <Container className="pt-section">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Eyebrow rule>Living in {area.name}</Eyebrow>
            {guide?.summary ? (
              <p className="mt-6 font-heading text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15]">
                {guide.summary}
              </p>
            ) : null}
            <div className="mt-8 space-y-5 text-lg leading-relaxed text-muted">
              {firstPara ? <p>{firstPara}</p> : null}
              {moreParas.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {!guide ? (
                <p>
                  We&apos;re writing this guide now. In the meantime, ask us anything about{" "}
                  {area.name}; we know it well.
                </p>
              ) : null}
            </div>
          </div>
          {facts.length ? (
            <aside aria-labelledby="facts" className="lg:col-span-4 lg:col-start-9">
              <h2 id="facts" className="eyebrow text-muted">
                At a glance
              </h2>
              <dl className="mt-4">
                {facts.map((f) => (
                  <div
                    key={f.label}
                    className="flex items-baseline justify-between gap-6 border-t border-line py-4"
                  >
                    <dt className="text-muted">{f.label}</dt>
                    <dd className="text-right font-medium">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          ) : null}
        </div>
      </Container>

      {/* Gallery */}
      {gallery.length ? (
        <section aria-label={`Photos of ${area.name}`} className="pt-section">
          <Container>
            <ul
              className={cx(
                "grid gap-4 md:gap-6",
                gallery.length >= 3 ? "md:grid-cols-12" : "md:grid-cols-2",
              )}
            >
              {gallery.map((p, i) => (
                <li
                  key={p.id}
                  className={cx(
                    "reveal",
                    gallery.length >= 3 &&
                      (i === 0 ? "md:col-span-7 md:row-span-2" : "md:col-span-5"),
                  )}
                >
                  <figure className="flex h-full flex-col">
                    <div
                      className={cx(
                        "relative overflow-hidden rounded-theme",
                        gallery.length >= 3 && i === 0
                          ? "aspect-[4/5] md:aspect-auto md:flex-1"
                          : "aspect-[3/2]",
                      )}
                    >
                      <Photo
                        photo={p}
                        sizes={
                          gallery.length >= 3 && i === 0
                            ? "(min-width: 768px) 55vw, 100vw"
                            : "(min-width: 768px) 40vw, 100vw"
                        }
                      />
                    </div>
                    <figcaption className="mt-2.5">
                      <PhotoCredit photo={p} />
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {/* The market now */}
      <section aria-labelledby="market" className="mt-section bg-sunken py-section">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                id="market"
                className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]"
              >
                The market now
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                Asking prices of homes for sale in {area.name} on this site, as of{" "}
                {formatUpdated(source.updatedAt, config.region.timezone)}.
                {source.mode === "sample" ? " These figures come from sample listings." : ""} Sold
                prices and trends will appear here where the MLS allows them.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-10 lg:col-span-8 lg:grid-cols-4">
              {[
                { label: "For sale now", value: String(snapshot.count) },
                {
                  label: "Median asking price",
                  value: snapshot.median ? compactPrice(snapshot.median) : "—",
                },
                {
                  label: "Price range",
                  value:
                    snapshot.low && snapshot.high
                      ? `${compactPrice(snapshot.low)}–${compactPrice(snapshot.high)}`
                      : "—",
                },
                {
                  label: "Median per sq ft",
                  value: snapshot.medianPerSqft ? fullPrice(snapshot.medianPerSqft) : "—",
                },
              ].map((s) => (
                <div key={s.label} className="border-t border-ink/20 pt-5">
                  <dt className="eyebrow text-muted">{s.label}</dt>
                  <dd className="mt-3 font-heading text-[clamp(1.75rem,3vw,2.75rem)] leading-none tabular-nums">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      {/* Homes for sale */}
      <section aria-labelledby="homes" className="pt-section">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="homes" className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]">
              Homes for sale in {area.name}
            </h2>
            {all.total ? (
              <ButtonLink href={`/search?area=${area.slug}`} variant="quiet">
                See all {all.total} on the map <Arrow />
              </ButtonLink>
            ) : null}
          </div>
          {homes.length ? (
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {homes.map((l) => (
                <li key={l.id}>
                  <ListingCard listing={l} idx={config.idx} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 max-w-xl text-lg text-muted">
              Nothing is listed in {area.name} right now. Homes here often sell before they reach
              the market, so tell us what you&apos;re looking for and we&apos;ll let you know first.
            </p>
          )}
        </Container>
      </section>

      {/* Nearby */}
      {nearby.length ? (
        <section aria-labelledby="nearby" className="pt-section">
          <Container>
            <h2 id="nearby" className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]">
              Nearby
            </h2>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
              {nearby.map((a) => (
                <li key={a.slug}>
                  <AreaCard
                    tenant={tenant}
                    area={a}
                    homes={source.search({ area: a.slug }).total}
                  />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <ContactBand
        config={config}
        slug={area.slug}
        title={`Thinking about ${area.name}?`}
        body={`We can tell you what has sold, what's coming up and what it costs to own here, before it shows up online.`}
        action={{
          href: `/contact?about=${encodeURIComponent(area.name)}`,
          label: `Ask about ${area.name}`,
        }}
      />
    </SiteShell>
  );
}
