import type { Metadata } from "next";
import { LeadForm } from "@/components/lead-form";
import { LocationMap } from "@/components/listing/location-map";
import { PaperHero, PhotoHero } from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { Container } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { telHref } from "@/lib/format";
import { MAP_STYLE_URL } from "@/lib/map-config";
import { pageMetadata } from "@/lib/seo";
import { getPhoto } from "@/lib/tenant-model";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await requireTenant();
  const page = tenant.pages?.contact;
  return pageMetadata(tenant, {
    title: page?.title ?? `Contact ${tenant.config.name}`,
    description:
      page?.lede ?? `Call, email or send a note to ${tenant.config.name}. A person will answer.`,
    path: "/contact",
    image: getPhoto(tenant, page?.hero)?.image,
  });
}

type Props = { searchParams: Promise<{ about?: string | string[] }> };

/** `?about=` from other pages' buttons, as plain text of a sensible length. */
function topic(raw: string | string[] | undefined): string | undefined {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.replace(/\s+/g, " ").trim();
  return value ? value.slice(0, 120) : undefined;
}

export default async function ContactPage({ searchParams }: Props) {
  const tenant = await requireTenant();
  const { config } = tenant;
  const page = tenant.pages?.contact;
  const title = page?.title ?? "Talk to us";
  const hero = getPhoto(tenant, page?.hero);
  const about = topic((await searchParams).about);
  const office = config.brokerage.office;

  return (
    <SiteShell tenant={tenant} overlay={Boolean(hero)}>
      {hero ? (
        <PhotoHero photo={hero} eyebrow={page?.eyebrow} title={title} lede={page?.lede} short />
      ) : (
        <PaperHero
          seed={`${config.slug}-contact`}
          eyebrow={page?.eyebrow}
          title={title}
          lede={page?.lede}
        />
      )}

      <Container className="py-section">
        <div className="grid gap-16 lg:grid-cols-12">
          <section aria-labelledby="write" className="lg:col-span-7">
            <h2 id="write" className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]">
              Send a note
            </h2>
            <p className="mt-4 max-w-lg text-lg text-muted">
              {about ? `About ${about}. ` : ""}A person on the team will answer, usually the same
              day.
            </p>
            <LeadForm
              className="mt-10"
              kind="contact"
              subject={about}
              consentText={config.compliance.leadConsent}
              defaultMessage={about ? `I'd like to know more about ${about}.` : ""}
              submitLabel="Send"
              successBody={`If it's urgent, call ${config.contact.phone}.`}
            />
          </section>

          <aside aria-label="Other ways to reach us" className="lg:col-span-4 lg:col-start-9">
            <dl className="grid gap-8">
              <div>
                <dt className="eyebrow text-muted">Call</dt>
                <dd className="mt-2">
                  <a
                    href={telHref(config.contact.phone)}
                    className="font-heading text-3xl text-ink no-underline hover:underline"
                  >
                    {config.contact.phone}
                  </a>
                </dd>
              </div>
              {config.contact.email ? (
                <div>
                  <dt className="eyebrow text-muted">Email</dt>
                  <dd className="mt-2 text-lg break-words">
                    <a href={`mailto:${config.contact.email}`} className="text-ink">
                      {config.contact.email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {office ? (
                <div>
                  <dt className="eyebrow text-muted">Office</dt>
                  <dd className="mt-2 text-lg leading-relaxed">
                    <address className="not-italic">
                      {config.brokerage.name}
                      <br />
                      {office.street}
                      <br />
                      {office.city}, {office.region} {office.postalCode}
                    </address>
                  </dd>
                </div>
              ) : null}
            </dl>
            {office?.location ? (
              <div className="mt-10">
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
          </aside>
        </div>
      </Container>
    </SiteShell>
  );
}
