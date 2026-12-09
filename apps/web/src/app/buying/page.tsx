import type { Metadata } from "next";
import { LeadForm } from "@/components/lead-form";
import { MortgageCalculator } from "@/components/mortgage-calculator";
import {
  ContactBand,
  Faq,
  PaperHero,
  PhotoHero,
  ProseSections,
  Steps,
} from "@/components/page-blocks";
import { SiteShell } from "@/components/site-shell";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { compactPrice } from "@/lib/format";
import { listingSource } from "@/lib/listings";
import { marketSnapshot } from "@/lib/market";
import { pageMetadata } from "@/lib/seo";
import { getPhoto } from "@/lib/tenant-model";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await requireTenant();
  const page = tenant.pages?.buying;
  return pageMetadata(tenant, {
    title: page?.title ?? `Buying in ${tenant.config.region.city}`,
    description:
      page?.lede ??
      `How buying a home in ${tenant.config.region.city} works, step by step, with ${tenant.config.name}.`,
    path: "/buying",
    image: getPhoto(tenant, page?.hero)?.image,
  });
}

/** A round example price for the calculator: the median asking price, to the nearest $25k. */
function examplePrice(median: number | null): number {
  if (!median) return 1_000_000;
  return Math.round(median / 25_000) * 25_000;
}

export default async function BuyingPage() {
  const tenant = await requireTenant();
  const { config } = tenant;
  const page = tenant.pages?.buying;
  const title = page?.title ?? `Buying in ${config.region.city}`;
  const hero = getPhoto(tenant, page?.hero);
  const snapshot = marketSnapshot(
    listingSource(tenant).search({}, "newest", { perPage: 1000 }).listings,
  );
  const price = examplePrice(snapshot.median);

  const actions = (onInk: boolean) => (
    <div className="animate-rise mt-10 flex flex-wrap gap-3">
      <ButtonLink href="/search" tone={onInk ? "dark" : undefined}>
        Search homes
      </ButtonLink>
      <ButtonLink href="#talk" variant="outline" tone={onInk ? "dark" : undefined}>
        Talk to us first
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
          seed={`${config.slug}-buying`}
          eyebrow={page?.eyebrow}
          title={title}
          lede={page?.lede}
        >
          {actions(false)}
        </PaperHero>
      )}

      <Steps steps={page?.steps ?? []} heading="How buying works" id="process" />

      <ProseSections sections={page?.sections ?? []} />

      <section aria-labelledby="costs" className="mt-section bg-sunken py-section">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="costs" className="font-heading text-[clamp(2rem,4vw,3.5rem)] leading-[1.02]">
                What it costs each month
              </h2>
              <p className="mt-5 max-w-sm leading-relaxed text-muted">
                Start from a price and see the monthly cost with tax and insurance. The example is
                the median asking price on this site today
                {snapshot.median ? ` (${compactPrice(snapshot.median)})` : ""}. Change anything.
              </p>
            </div>
            <div className="rounded-theme bg-paper p-6 md:p-10 lg:col-span-8">
              <MortgageCalculator price={price} defaults={config.mortgage} editablePrice />
            </div>
          </div>
        </Container>
      </section>

      <Faq items={page?.faq ?? []} heading="Buyer questions" id="faq" />

      <ContactBand
        id="talk"
        config={config}
        slug={`${config.slug}-buying`}
        title="Tell us what you're looking for"
        body={`How you'll use the home, when, and roughly what you'd like to spend. We'll send what fits, including homes that aren't online yet, and answer any question about ${config.region.city}.`}
      >
        <LeadForm
          kind="buying"
          subject="Buying"
          consentText={config.compliance.leadConsent}
          submitLabel="Send"
          successBody={`We'll reply soon. If it's urgent, call ${config.contact.phone}.`}
          onInk
        />
      </ContactBand>
    </SiteShell>
  );
}
