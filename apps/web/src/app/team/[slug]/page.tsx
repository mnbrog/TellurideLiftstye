import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { LeadForm } from "@/components/lead-form";
import { ListingCard } from "@/components/listing/listing-card";
import { ContactBand } from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { PhoneIcon } from "@/components/site-header";
import { MemberCard, Portrait } from "@/components/team/member-card";
import { Arrow, ButtonLink, Container, Eyebrow } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { callName, telHref } from "@/lib/format";
import { featuredListings, listingsByAgent } from "@/lib/listings";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { personJsonLd } from "@/lib/structured-data";
import { getMember, getPhoto } from "@/lib/tenant-model";

type Props = { params: Promise<{ slug: string }> };

async function load(params: Props["params"]) {
  const tenant = await requireTenant();
  const { slug } = await params;
  const member = getMember(tenant, slug);
  if (!member) notFound();
  return { tenant, member };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, member } = await load(params);
  const role = member.title ? `${member.title}, ${tenant.config.name}` : tenant.config.name;
  return pageMetadata(tenant, {
    title: `${member.name}, ${role}`,
    description:
      member.bio ||
      `${member.name} is part of ${tenant.config.name} in ${tenant.config.region.city}.`,
    path: `/team/${member.slug}`,
    image: getPhoto(tenant, member.photo)?.image,
  });
}

export default async function MemberPage({ params }: Props) {
  const { tenant, member } = await load(params);
  const { config } = tenant;
  const first = callName(member.name);
  const origin = await siteOrigin();

  const own = listingsByAgent(tenant, member.name, 6);
  const homes = own.length ? own : featuredListings(tenant, 3);
  const others = tenant.team.filter((m) => m.slug !== member.slug).slice(0, 3);

  const phone = member.phone ?? config.contact.phone;
  const email = member.email ?? config.contact.email;
  const contact = [
    {
      label: member.phone ? "Direct" : "Office",
      value: phone,
      href: telHref(phone),
    },
    ...(email
      ? [{ label: member.email ? "Email" : "Team email", value: email, href: `mailto:${email}` }]
      : []),
    ...(member.license ? [{ label: "License", value: member.license }] : []),
    { label: "Brokerage", value: config.brokerage.name },
  ];

  return (
    <SiteShell tenant={tenant}>
      <JsonLd data={personJsonLd(member, origin)} />

      <Container className="pt-8 md:pt-12">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/team" className="text-muted no-underline hover:text-ink">
                The team
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">
              {member.name}
            </li>
          </ol>
        </nav>

        <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-12 md:gap-12 lg:gap-16">
          <div className="md:col-span-5">
            <Portrait
              tenant={tenant}
              member={member}
              priority
              className="aspect-[3/2] md:aspect-[4/5]"
              sizes="(min-width: 768px) 40vw, 100vw"
            />
          </div>
          <div className="flex flex-col md:col-span-7 md:pt-4 lg:col-span-6 lg:col-start-7">
            {member.title ? <Eyebrow rule>{member.title}</Eyebrow> : null}
            <h1 className="mt-5 font-heading text-[clamp(2.5rem,6vw,5rem)] leading-[0.98]">
              {member.name}
            </h1>
            {member.bio ? (
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted md:text-xl">
                {member.bio}
              </p>
            ) : null}

            <dl className="mt-10 grid gap-x-8 gap-y-6 border-t border-line pt-8 sm:grid-cols-2">
              {contact.map((c) => (
                <div key={c.label}>
                  <dt className="eyebrow text-muted">{c.label}</dt>
                  <dd className="mt-2 text-lg break-words">
                    {c.href ? (
                      <a href={c.href} className="text-ink">
                        {c.value}
                      </a>
                    ) : (
                      c.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="#contact">Send {first} a note</ButtonLink>
              <ButtonLink href={telHref(phone)} variant="outline">
                <PhoneIcon className="size-4" /> Call
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>

      {member.story.length || member.focus.length ? (
        <section aria-labelledby="story" className="pt-section">
          <Container>
            <div className="grid gap-12 border-t border-line pt-12 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2
                  id="story"
                  className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]"
                >
                  About {first}
                </h2>
              </div>
              <div className="lg:col-span-7 lg:col-start-6">
                {member.story.map((p, i) => (
                  <p
                    key={i}
                    className={
                      i === 0
                        ? "font-heading text-[1.5rem] leading-snug md:text-[1.75rem]"
                        : "mt-6 max-w-2xl text-lg leading-relaxed text-ink/85"
                    }
                  >
                    {p}
                  </p>
                ))}
                {member.focus.length ? (
                  <div className={member.story.length ? "mt-12" : ""}>
                    <h3 className="eyebrow text-muted">Knows best</h3>
                    <ul className="mt-4 divide-y divide-line border-y border-line">
                      {member.focus.map((f) => (
                        <li key={f} className="flex items-center gap-4 py-4 text-lg">
                          <span aria-hidden="true" className="h-px w-6 bg-accent" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          </Container>
        </section>
      ) : null}

      {homes.length ? (
        <section aria-labelledby="homes" className="pt-section">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="homes"
                  className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]"
                >
                  {own.length ? `${first}'s listings` : "Homes for sale now"}
                </h2>
                {own.length ? null : (
                  <p className="mt-3 max-w-xl text-muted">
                    {first} can show you any home listed with the MLS, not only the team&apos;s own.
                  </p>
                )}
              </div>
              <ButtonLink href="/search" variant="quiet">
                Search all homes <Arrow />
              </ButtonLink>
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {homes.map((l) => (
                <li key={l.id}>
                  <ListingCard listing={l} idx={config.idx} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {others.length ? (
        <section aria-labelledby="others" className="pt-section">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2
                id="others"
                className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.02]"
              >
                Also on the team
              </h2>
              <ButtonLink href="/team" variant="quiet">
                Everyone <Arrow />
              </ButtonLink>
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((m) => (
                <li key={m.slug}>
                  <MemberCard tenant={tenant} member={m} compact />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}
      <ContactBand
        id="contact"
        config={config}
        slug={member.slug}
        title={`Talk to ${first}`}
        body={`Ask about a home, an area or what yours might sell for. ${first} will reply personally, usually the same day.`}
      >
        <LeadForm
          kind="agent"
          subject={member.name}
          consentText={config.compliance.leadConsent}
          defaultMessage={`Hi ${first}, `}
          submitLabel={`Send to ${first}`}
          successBody={`${first} will reply soon. If it's urgent, call ${phone}.`}
          onInk
        />
      </ContactBand>
    </SiteShell>
  );
}
