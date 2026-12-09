import type { TenantConfig } from "@realtor/config";
import { telHref } from "@/lib/format";
import type { TenantImages } from "@/lib/tenant-types";
import { Logo } from "@/components/logo";

const socialLabels = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" } as const;

/** Every public page ends with this. It always carries the tenant's IDX disclaimer. */
export function SiteFooter({
  config,
  year,
  images,
}: {
  config: TenantConfig;
  year: number;
  images?: TenantImages;
}) {
  const office = config.brokerage.office;
  const social = (Object.keys(socialLabels) as Array<keyof typeof socialLabels>).flatMap((k) => {
    const href = config.social[k];
    return href ? [{ href, label: socialLabels[k] }] : [];
  });

  return (
    <footer className="mt-section bg-ink text-paper">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-16 pb-10 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-5">
          {images?.logoOnDark && config.logo?.onDark ? (
            <Logo
              image={images.logoOnDark}
              alt={config.logo.onDark.alt}
              className="h-10 w-auto max-w-full sm:h-12"
            />
          ) : (
            <p className="font-heading text-3xl">{config.name}</p>
          )}
          {config.tagline ? (
            <p className="mt-2 text-sm text-accent-on-ink">{config.tagline}</p>
          ) : null}
          <p className="mt-6 text-sm text-paper/80">{config.brokerage.name}</p>
        </div>

        <div className="space-y-2 text-sm md:col-span-4">
          <p className="eyebrow text-paper/75">Visit or call</p>
          {office ? (
            <address className="leading-relaxed text-paper/90 not-italic">
              {office.street}
              <br />
              {office.city}, {office.region} {office.postalCode}
            </address>
          ) : null}
          <p>
            <a href={telHref(config.contact.phone)} className="text-paper">
              {config.contact.phone}
            </a>
          </p>
          {config.contact.email ? (
            <p>
              <a href={`mailto:${config.contact.email}`} className="text-paper">
                {config.contact.email}
              </a>
            </p>
          ) : null}
        </div>

        {social.length > 0 ? (
          <nav aria-label="Social media" className="text-sm md:col-span-3">
            <p className="eyebrow text-paper/75">Follow</p>
            <ul className="mt-2 space-y-2">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} rel="noopener noreferrer" className="text-paper">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
        <div className="grid gap-4 border-t border-paper/15 pt-8 text-xs leading-relaxed text-paper/75 md:grid-cols-2 md:gap-10">
          <p data-testid="idx-disclaimer">{config.idx.disclaimer}</p>
          <div className="space-y-3">
            <p>{config.compliance.fairHousingStatement}</p>
            <p>Equal Housing Opportunity.</p>
          </div>
        </div>
        <p className="mt-8 text-xs text-paper/75">
          © {year} {config.name}
        </p>
      </div>
    </footer>
  );
}
