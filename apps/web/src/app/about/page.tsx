import type { Metadata } from "next";
import { LocationMap } from "@/components/listing/location-map";
import {
  ContactBand,
  Highlights,
  PaperHero,
  PhotoHero,
  ProseSections,
  Testimonials,
} from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { MemberCard } from "@/components/team/member-card";
import { Arrow, ButtonLink, Container } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { telHref } from "@/lib/format";
import { MAP_STYLE_URL } from "@/lib/map-config";
import { pageMetadata } from "@/lib/seo";
import { getPhoto } from "@/lib/tenant-model";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await requireTenant();
  const page = tenant.pages?.about;
  return pageMetadata(tenant, {
    title: page?.title ?? `About ${tenant.config.name}`,
    description:
      page?.lede ?? `Who we are at ${tenant.config.name}, how we work and where to find us.`,
    path: "/about",
    image: getPhoto(tenant, page?.hero)?.image,
  });
}

const h2 = "font-heading text-[clamp(2rem,4vw,3.5rem)] leading-[1.02]";

export default async function AboutPage() {
  const tenant = await requireTenant();
  const { config, home, team } = tenant;
  const page = tenant.pages?.about;
  const title = page?.title ?? `About ${config.name}`;
  const hero = getPhoto(tenant, page?.hero);
  const office = config.brokerage.office;
  const officeLine = office
    ? `${office.street}, ${office.city}, ${office.region} ${office.postalCode}`
    : undefined;
  const directions = officeLine
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(officeLine)}`
    : undefined;

  return (
    <SiteShell tenant={tenant} overlay={Boolean(hero)}>
      {hero ? (
        <PhotoHero photo={hero} eyebrow={page?.eyebrow} title={title} lede={page?.lede} />
      ) : (
        <PaperHero
          seed={`${config.slug}-about`}
          eyebrow={page?.eyebrow}
          title={title}
          lede={page?.lede}
        />
      )}

      {home.stats.length ? (
        <Container className="pt-section">
          <dl className="grid gap-x-10 gap-y-10 border-t border-line pt-10 sm:grid-cols-3">
            {home.stats.map((s) => (
              <div key={s.label} className="reveal flex flex-col-reverse gap-3">
                <dt className="text-muted">{s.label}</dt>
                <dd className="font-heading text-[clamp(3rem,6vw,5rem)] leading-none tabular-nums">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-sm text-muted">Figures reported by {config.name}.</p>
        </Container>
      ) : null}

      <ProseSections sections={page?.sections ?? []} />

      <Highlights
        heading={page?.highlightsHeading ?? "How we work"}
        items={page?.highlights ?? []}
        id="values"
      />

      {team.length ? (
        <section aria-labelledby="team" className="pt-section">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-10">
              <h2 id="team" className={h2}>
                The team
              </h2>
              <ButtonLink href="/team" variant="quiet">
                Meet everyone <Arrow />
              </ButtonLink>
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {team.slice(0, 3).map((m) => (
                <li key={m.slug}>
                  <MemberCard tenant={tenant} member={m} compact />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <Testimonials items={home.testimonials} slug={`${config.slug}-about`} />

      {page?.press.length ? (
        <section aria-labelledby="press" className="pt-section">
          <Container>
            <div className="grid gap-10 lg:grid-cols-12">
              <h2 id="press" className={`${h2} lg:col-span-4`}>
                In the press
              </h2>
              <ul className="border-b border-line lg:col-span-8">
                {page.press.map((p) => (
                  <li
                    key={`${p.outlet}-${p.title}`}
                    className="grid gap-2 border-t border-line py-6 sm:grid-cols-[10rem_1fr] sm:gap-6"
                  >
                    <p className="eyebrow pt-1.5 text-accent">{p.outlet}</p>
                    <div>
                      <p className="font-heading text-xl leading-snug md:text-2xl">
                        {p.url ? (
                          <a href={p.url} rel="noopener" className="text-ink">
                            {p.title}
                          </a>
                        ) : (
                          p.title
                        )}
                      </p>
                      {p.date ? <p className="mt-1.5 text-sm text-muted">{p.date}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>
      ) : null}

      {office ? (
        <section aria-labelledby="office" className="pt-section">
          <Container>
            <div className="grid gap-10 border-t border-line pt-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 id="office" className={h2}>
                  Visit the office
                </h2>
                <address className="mt-6 text-lg leading-relaxed not-italic">
                  {config.brokerage.name}
                  <br />
                  {office.street}
                  <br />
                  {office.city}, {office.region} {office.postalCode}
                </address>
                <p className="mt-4 text-lg">
                  <a href={telHref(config.contact.phone)} className="text-ink">
                    {config.contact.phone}
                  </a>
                  {config.contact.email ? (
                    <>
                      <br />
                      <a href={`mailto:${config.contact.email}`} className="text-ink">
                        {config.contact.email}
                      </a>
                    </>
                  ) : null}
                </p>
                {directions ? (
                  <ButtonLink
                    href={directions}
                    variant="outline"
                    className="mt-8"
                    rel="noopener"
                    target="_blank"
                  >
                    Directions <span className="sr-only">(opens in a new tab)</span>
                    <Arrow />
                  </ButtonLink>
                ) : null}
              </div>
              {office.location ? (
                <div className="lg:col-span-8">
                  <LocationMap
                    lng={office.location[0]}
                    lat={office.location[1]}
                    approximate={false}
                    styleUrl={MAP_STYLE_URL}
                    zoom={15}
                    label={`Map of the ${config.brokerage.name} office`}
                  />
                </div>
              ) : null}
            </div>
          </Container>
        </section>
      ) : null}

      <ContactBand
        config={config}
        slug={`${config.slug}-about`}
        title="Start with a conversation"
        body="Buying, selling or just curious about the valley: tell us where you are and we'll take it from there."
      />
    </SiteShell>
  );
}
