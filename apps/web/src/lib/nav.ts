/** Site navigation. The same routes exist for every tenant. */
export const primaryNav = [
  { href: "/search", label: "Search homes" },
  { href: "/areas", label: "Areas" },
  { href: "/buying", label: "Buying" },
  { href: "/selling", label: "Selling" },
  { href: "/team", label: "Team" },
  { href: "/about", label: "About" },
] as const;

export const legalNav = [
  { href: "/privacy", label: "Privacy" },
  { href: "/mls-disclaimer", label: "MLS disclaimer" },
  { href: "/fair-housing", label: "Fair housing" },
  { href: "/accessibility", label: "Accessibility" },
  { href: "/credits", label: "Photo credits" },
] as const;

/** True when `href` is the current page or a parent of it. */
export function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
