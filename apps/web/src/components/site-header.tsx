import type { TenantConfig } from "@realtor/config";
import Link from "next/link";
import { telHref } from "@/lib/format";

const NAV = [
  { href: "/search", label: "Search homes" },
  { href: "/areas", label: "Areas" },
  { href: "/team", label: "Team" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ config, preview }: { config: TenantConfig; preview: boolean }) {
  return (
    <header className="border-b border-line bg-paper">
      {preview ? (
        <p className="bg-ink px-5 py-2 text-center text-xs text-paper" data-testid="preview-notice">
          Preview site: listings are sample data, and forms don&apos;t send yet.
        </p>
      ) : null}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
        <Link href="/" className="font-heading text-xl text-ink no-underline">
          {config.name}
        </Link>
        <nav
          aria-label="Main"
          className="order-3 -mx-2 flex w-full gap-1 overflow-x-auto sm:order-2 sm:mx-0 sm:w-auto"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center px-2 whitespace-nowrap text-ink no-underline hover:text-accent"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <a
          href={telHref(config.contact.phone)}
          aria-label={`Call ${config.contact.phone}`}
          className="order-2 inline-flex min-h-11 shrink-0 items-center rounded-theme bg-accent px-4 text-sm font-medium whitespace-nowrap text-paper no-underline sm:order-3"
        >
          Call<span className="hidden sm:inline">&nbsp;{config.contact.phone}</span>
        </a>
      </div>
    </header>
  );
}
