import type { TenantConfig } from "@realtor/config";
import { formatDate, telHref } from "@/lib/format";

/** Every public page ends with this. It always carries the tenant's IDX disclaimer. */
export function SiteFooter({
  config,
  year,
  updated,
}: {
  config: TenantConfig;
  year: number;
  /** When the listing data last changed, shown as the MLS requires. */
  updated?: string;
}) {
  const office = config.brokerage.office;
  return (
    <footer className="mt-section border-t border-line bg-surface text-sm text-muted">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-2">
        <div className="space-y-1">
          <p className="font-heading text-lg text-ink">{config.name}</p>
          <p>{config.brokerage.name}</p>
          {office ? (
            <p>
              {office.street}, {office.city}, {office.region} {office.postalCode}
            </p>
          ) : null}
          <p>
            <a href={telHref(config.contact.phone)}>{config.contact.phone}</a>
            {config.contact.email ? (
              <>
                {" · "}
                <a href={`mailto:${config.contact.email}`}>{config.contact.email}</a>
              </>
            ) : null}
          </p>
        </div>
        <div className="space-y-3">
          <p data-testid="idx-disclaimer">{config.idx.disclaimer}</p>
          {updated ? (
            <p>
              Listing data from {config.mls.name}, last updated {formatDate(updated)}.
            </p>
          ) : null}
          <p>{config.compliance.fairHousingStatement}</p>
          <p>Equal Housing Opportunity.</p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 pb-8">
        <p>
          © {year} {config.name}
        </p>
      </div>
    </footer>
  );
}
