import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { ContactBand, PaperHero, PhotoHero } from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { MemberCard } from "@/components/team/member-card";
import { Container } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { personJsonLd } from "@/lib/structured-data";
import { getPhoto } from "@/lib/tenant-model";
import type { Tenant } from "@/lib/tenant-types";

function intro(tenant: Tenant) {
  return (
    tenant.pages?.team ?? {
      eyebrow: "The team",
      title: `The people behind ${tenant.config.name}`,
      lede: `Brokers who live and work in ${tenant.config.region.city}. You deal with the same people from the first call to the closing.`,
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
    path: "/team",
    image: getPhoto(tenant, page.hero)?.image,
  });
}

export default async function TeamPage() {
  const tenant = await requireTenant();
  const { config, team } = tenant;
  const page = intro(tenant);
  const hero = getPhoto(tenant, page.hero);
  const origin = await siteOrigin();

  return (
    <SiteShell tenant={tenant} overlay={Boolean(hero)}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: team.map((m, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: personJsonLd(m, origin),
          })),
        }}
      />
      {hero ? (
        <PhotoHero photo={hero} eyebrow={page.eyebrow} title={page.title} lede={page.lede} short />
      ) : (
        <PaperHero
          seed={`${config.slug}-team`}
          eyebrow={page.eyebrow}
          title={page.title}
          lede={page.lede}
        />
      )}

      <Container className="pt-section">
        <h2 className="sr-only">Everyone on the team</h2>
        {team.length ? (
          <ul className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m) => (
              <li key={m.slug} className="reveal">
                <MemberCard tenant={tenant} member={m} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-xl text-lg text-muted">
            Team profiles are on their way. In the meantime, call {config.contact.phone} and a
            person will answer.
          </p>
        )}
      </Container>

      <ContactBand
        config={config}
        slug={`${config.slug}-team`}
        title="Not sure who to ask?"
        body="Send a note to the whole team. Whoever knows your area or property type best will answer, usually the same day."
      />
    </SiteShell>
  );
}
