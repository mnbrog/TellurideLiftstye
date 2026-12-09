"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isCurrent, primaryNav } from "@/lib/nav";

/**
 * The header's only client code: marks <html data-scrolled> once the page
 * moves (so an overlay header turns solid), marks the current nav link, and
 * runs the mobile menu. Everything else in the header is server-rendered.
 */
export function HeaderScrollWatch() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => root.toggleAttribute("data-scrolled", window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return null;
}

export function NavLinks() {
  const pathname = usePathname() ?? "";
  return (
    <ul className="flex items-center gap-7 text-[0.8125rem] tracking-[0.02em]">
      {primaryNav.map((item) => {
        const current = isCurrent(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className="nav-link relative py-2 no-underline"
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Full-screen menu for small screens, on a native <dialog> (focus trap and Escape for free). */
export function MobileMenu({ phone, telHref }: { phone: string; telHref: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "";

  // Close when the route changes.
  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        className="menu-button inline-flex size-11 items-center justify-center rounded-theme lg:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          ref.current?.showModal();
          setOpen(true);
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M4 8h16M4 16h16" />
        </svg>
      </button>
      <dialog
        ref={ref}
        className="mobile-menu m-0 h-dvh max-h-none w-full max-w-none bg-ink p-0 text-paper backdrop:bg-ink/60"
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <div className="flex h-full flex-col px-5 pt-4 pb-8 sm:px-8">
          <div className="flex h-12 items-center justify-end">
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center"
              aria-label="Close menu"
              onClick={() => ref.current?.close()}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <nav aria-label="Main" className="mt-6 flex-1">
            <ul className="space-y-1">
              {[
                { href: "/", label: "Home" },
                ...primaryNav,
                { href: "/contact", label: "Contact" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={
                      isCurrent(pathname, item.href) && item.href !== "/" ? "page" : undefined
                    }
                    className="block py-2 font-heading text-4xl text-paper no-underline aria-[current=page]:text-accent-on-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <a
            href={telHref}
            className="mt-8 inline-flex min-h-12 items-center justify-center rounded-theme bg-paper px-6 text-sm font-medium text-ink no-underline"
          >
            Call {phone}
          </a>
        </div>
      </dialog>
    </>
  );
}
