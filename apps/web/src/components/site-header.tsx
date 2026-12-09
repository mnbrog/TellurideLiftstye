import type { TenantConfig } from "@realtor/config";
import { telHref } from "@/lib/format";
import type { TenantImages } from "@/lib/tenant-types";
import { Logo } from "@/components/logo";

/**
 * In-page links only until the search, area and team routes exist (M2–M3),
 * so the header never points at a page that 404s.
 */
const sections = [
  { href: "#areas", label: "Areas" },
  { href: "#team", label: "Team" },
  { href: "#contact", label: "Contact" },
] as const;

export function SiteHeader({ config, images }: { config: TenantConfig; images?: TenantImages }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur-md supports-[backdrop-filter]:bg-paper/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <a
          href="/"
          className="flex items-center font-heading text-xl leading-none text-ink no-underline sm:text-2xl"
          aria-label={`${config.name}, home`}
        >
          {images?.logo && config.logo ? (
            <Logo image={images.logo} alt={config.logo.alt} preload className="h-7 w-auto sm:h-8" />
          ) : (
            config.name
          )}
        </a>
        <nav aria-label="Sections" className="hidden md:block">
          <ul className="flex items-center gap-8 text-sm">
            {sections.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  className="text-ink/80 no-underline transition-colors duration-200 hover:text-accent"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href={telHref(config.contact.phone)}
          aria-label={`Call ${config.contact.phone}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-theme bg-accent px-4 text-sm font-medium whitespace-nowrap text-paper no-underline transition-[filter] duration-200 hover:brightness-110"
        >
          <PhoneIcon />
          Call<span className="hidden sm:inline">&nbsp;{config.contact.phone}</span>
        </a>
      </div>
    </header>
  );
}

export function PhoneIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  );
}
