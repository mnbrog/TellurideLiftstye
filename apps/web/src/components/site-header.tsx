import Link from "next/link";
import type { TenantConfig } from "@realtor/config";
import { telHref } from "@/lib/format";
import type { TenantImages } from "@/lib/tenant-types";
import { Logo } from "@/components/logo";
import { HeaderScrollWatch, MobileMenu, NavLinks } from "@/components/header-behavior";

/**
 * Fixed header. With `overlay` it starts transparent over a full-bleed photo
 * (light text, logo turned white) and turns solid once the page scrolls; the
 * styles live in globals.css under `.site-header`.
 */
export function SiteHeader({
  config,
  images,
  overlay = false,
}: {
  config: TenantConfig;
  images?: TenantImages;
  overlay?: boolean;
}) {
  return (
    <header className="site-header" data-overlay={overlay ? "" : undefined}>
      <HeaderScrollWatch />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 w-full max-w-[90rem] items-center justify-between gap-6 px-5 sm:px-8 lg:h-20 lg:px-12">
        <Link
          href="/"
          className="flex shrink-0 items-center font-heading text-xl leading-none no-underline sm:text-2xl"
          aria-label={`${config.name}, home`}
        >
          {images?.logo && config.logo ? (
            <Logo
              image={images.logo}
              alt={config.logo.alt}
              preload
              className="logo-img h-7 w-auto sm:h-8"
            />
          ) : (
            config.name
          )}
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks />
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/contact" className="header-cta hidden sm:inline-flex">
            Contact
          </Link>
          <a
            href={telHref(config.contact.phone)}
            aria-label={`Call ${config.contact.phone}`}
            className="header-call"
          >
            <PhoneIcon />
            <span className="hidden xl:inline">{config.contact.phone}</span>
            <span className="xl:hidden">Call</span>
          </a>
          <MobileMenu phone={config.contact.phone} telHref={telHref(config.contact.phone)} />
        </div>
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
