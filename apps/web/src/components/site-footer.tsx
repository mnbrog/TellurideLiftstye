import Link from "next/link";
import type { TenantConfig } from "@realtor/config";
import { telHref } from "@/lib/format";
import { legalNav, primaryNav } from "@/lib/nav";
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
  const heading = "eyebrow text-paper/75";
  const link = "text-paper/90 no-underline transition-colors hover:text-paper";

  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto grid max-w-[90rem] gap-12 px-5 pt-20 pb-12 sm:px-8 md:grid-cols-12 lg:px-12">
        <div className="md:col-span-12 lg:col-span-5">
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
            <p className="mt-6 font-heading text-2xl text-accent-on-ink">{config.tagline}</p>
          ) : null}
          <p className="mt-2 text-sm text-paper/80">{config.brokerage.name}</p>
        </div>

        <nav aria-label="Explore" className="text-sm md:col-span-4 lg:col-span-2">
          <p className={heading}>Explore</p>
          <ul className="mt-4 space-y-3">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={link}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contact" className={link}>
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <div className="space-y-3 text-sm md:col-span-4 lg:col-span-3">
          <p className={heading}>Visit or call</p>
          {office ? (
            <address className="mt-4 leading-relaxed text-paper/90 not-italic">
              {office.street}
              <br />
              {office.city}, {office.region} {office.postalCode}
            </address>
          ) : null}
          <p>
            <a href={telHref(config.contact.phone)} className={link}>
              {config.contact.phone}
            </a>
          </p>
          {config.contact.email ? (
            <p>
              <a href={`mailto:${config.contact.email}`} className={link}>
                {config.contact.email}
              </a>
            </p>
          ) : null}
        </div>

        {social.length > 0 ? (
          <nav aria-label="Social media" className="text-sm md:col-span-4 lg:col-span-2">
            <p className={heading}>Follow</p>
            <ul className="mt-4 space-y-3">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} rel="noopener noreferrer" className={link}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      <div className="mx-auto max-w-[90rem] px-5 pb-10 sm:px-8 lg:px-12">
        <div className="grid gap-6 border-t border-paper/15 pt-8 text-xs leading-relaxed text-paper/75 md:grid-cols-2 md:gap-12">
          <p data-testid="idx-disclaimer">{config.idx.disclaimer}</p>
          <div className="space-y-3">
            <p>{config.compliance.fairHousingStatement}</p>
            <p className="flex items-center gap-2">
              <EqualHousingIcon />
              Equal Housing Opportunity.
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-4 text-xs text-paper/75 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {config.name}. {config.brokerage.name}.
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {legalNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-paper/75 no-underline hover:text-paper">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

/** The equal housing house mark, drawn inline so it inherits the text color. */
function EqualHousingIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor">
      <path d="M12 2 1 10h3v11h16V10h3L12 2Zm6 17H6v-9.6L12 5l6 4.4V19Zm-9-7h6v1.6H9V12Zm0 3h6v1.6H9V15Z" />
    </svg>
  );
}
