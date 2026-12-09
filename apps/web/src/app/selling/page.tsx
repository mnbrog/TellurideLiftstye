import type { Metadata } from "next";
import { LeadForm } from "@/components/lead-form";
import {
  ContactBand,
  Faq,
  Highlights,
  PaperHero,
  PhotoHero,
  ProseSections,
  Steps,
} from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { ButtonLink } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { telHref } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { getPhoto } from "@/lib/tenant-model";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await requireTenant();
  const page = tenant.pages?.selling;
  return pageMetadata(tenant, {
    title: page?.title ?? `Selling in ${tenant.config.region.city}`,
    description:
      page?.lede ??
      `How selling a home in ${tenant.config.region.city} works, step by step, with ${tenant.config.name}.`,
    path: "/selling",
    image: getPhoto(tenant, page?.hero)?.image,
  });
}

export default async function SellingPage() {
  const tenant = await requireTenant();
  const { config } = tenant;
  const page = tenant.pages?.selling;
  const title = page?.title ?? `Selling in ${config.region.city}`;
  const hero = getPhoto(tenant, page?.hero);

  const actions = (onInk: boolean) => (
    <div className="animate-rise mt-10 flex flex-wrap gap-3">
      <ButtonLink href="#valuation" tone={onInk ? "dark" : undefined}>
        Ask for a home valuation
      </ButtonLink>
      <ButtonLink
        href={telHref(config.contact.phone)}
        variant="outline"
        tone={onInk ? "dark" : undefined}
      >
        Call {config.contact.phone}
      </ButtonLink>
    </div>
  );

  return (
    <SiteShell tenant={tenant} overlay={Boolean(hero)}>
      {hero ? (
        <PhotoHero photo={hero} eyebrow={page?.eyebrow} title={title} lede={page?.lede}>
          {actions(true)}
        </PhotoHero>
      ) : (
        <PaperHero
          seed={`${config.slug}-selling`}
          eyebrow={page?.eyebrow}
          title={title}
          lede={page?.lede}
        >
          {actions(false)}
        </PaperHero>
      )}

      <Steps steps={page?.steps ?? []} heading="How selling works" id="process" />

      <Highlights
        heading={page?.highlightsHeading ?? "How we market your home"}
        items={page?.highlights ?? []}
        id="marketing"
        onInk
      />

      <ProseSections sections={page?.sections ?? []} />

      <Faq items={page?.faq ?? []} heading="Seller questions" id="faq" />

      <ContactBand
        id="valuation"
        config={config}
        slug={`${config.slug}-selling`}
        title="What is your home worth?"
        body="Tell us the address and when you might sell. We'll look at recent sales nearby and what's competing now, and send you a range with the reasoning behind it. Free, and no obligation."
      >
        <LeadForm
          kind="valuation"
          subject="Home valuation"
          consentText={config.compliance.leadConsent}
          submitLabel="Ask for a valuation"
          successTitle="Thank you. We'll start on your valuation."
          successBody={`We'll be in touch within a business day to arrange a visit. If it's urgent, call ${config.contact.phone}.`}
          onInk
        />
      </ContactBand>
    </SiteShell>
  );
}
