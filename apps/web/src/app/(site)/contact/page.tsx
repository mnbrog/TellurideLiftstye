import type { Metadata } from "next";
import { LeadForm } from "@/components/lead-form";
import { telHref } from "@/lib/format";
import { requireTenant } from "@/lib/require-tenant";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const { config } = await requireTenant();
  const office = config.brokerage.office;
  return (
    <main className="mx-auto grid max-w-6xl gap-12 px-5 py-12 md:grid-cols-[1fr_1.4fr]">
      <div>
        <h1 className="font-heading text-4xl">Contact</h1>
        <p className="mt-4 text-lg">
          Tell us what you&apos;re looking for, or what you&apos;d like to sell.
        </p>
        <dl className="mt-8 space-y-4">
          <div>
            <dt className="text-sm text-muted">Phone</dt>
            <dd>
              <a href={telHref(config.contact.phone)}>{config.contact.phone}</a>
            </dd>
          </div>
          {config.contact.email ? (
            <div>
              <dt className="text-sm text-muted">Email</dt>
              <dd>
                <a href={`mailto:${config.contact.email}`}>{config.contact.email}</a>
              </dd>
            </div>
          ) : null}
          {office ? (
            <div>
              <dt className="text-sm text-muted">Office</dt>
              <dd>
                {config.brokerage.name}
                <br />
                {office.street}
                <br />
                {office.city}, {office.region} {office.postalCode}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
      <div className="rounded-theme border border-line bg-surface p-6 md:p-8">
        <LeadForm kind="contact" consent={config.compliance.leadConsent} submitLabel="Send" />
      </div>
    </main>
  );
}
