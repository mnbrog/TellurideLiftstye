import type { Listing } from "@realtor/mls";
import { getPreset } from "@realtor/themes";
import Link from "next/link";
import { telHref } from "@/lib/format";
import type { Tenant } from "@/lib/tenant-types";
import { ListingCard } from "./listing-card";
import { PhotoPlaceholder } from "./photo-placeholder";
import { QuickSearch, examplePlaceholder } from "./search-form";

/**
 * Home page: hero with plain-English search, newest listings, areas, team and
 * contact. Content comes from config and seed; realtors edit it in /admin from M3.
 */
export function HomePage({
  tenant,
  featured = [],
  areaCounts = {},
}: {
  tenant: Tenant;
  featured?: readonly Listing[];
  areaCounts?: Record<string, number>;
}) {
  const { config, home, team } = tenant;
  const preset = getPreset(config.theme.preset);
  const fullBleed = preset.hero === "full-bleed";

  return (
    <main>
      <section
        data-hero={preset.hero}
        className={
          fullBleed
            ? "relative overflow-hidden bg-ink text-paper"
            : "mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2 md:items-center"
        }
      >
        {fullBleed ? (
          <div aria-hidden="true" className="absolute inset-0 opacity-35">
            <PhotoPlaceholder seed={`${config.slug}-hero`} label="" />
          </div>
        ) : null}
        <div className={fullBleed ? "relative mx-auto max-w-6xl px-5 py-24 md:py-36" : ""}>
          {config.tagline ? (
            <p className="mb-3 text-sm tracking-wide uppercase opacity-80">{config.tagline}</p>
          ) : null}
          <h1 className="font-heading text-4xl leading-tight md:text-6xl">{home.hero.heading}</h1>
          {home.hero.subheading ? (
            <p className="mt-5 max-w-2xl text-lg opacity-90">{home.hero.subheading}</p>
          ) : null}
          <div className="mt-8">
            <QuickSearch placeholder={examplePlaceholder(config)} />
          </div>
        </div>
        {!fullBleed ? (
          <div className="hidden aspect-4/3 overflow-hidden rounded-theme md:block">
            <PhotoPlaceholder seed={`${config.slug}-hero`} label="" />
          </div>
        ) : null}
      </section>

      {home.intro ? (
        <section className="mx-auto max-w-3xl px-5 pt-section">
          <p className="text-xl leading-relaxed">{home.intro}</p>
        </section>
      ) : null}

      {featured.length > 0 ? (
        <section aria-labelledby="new-heading" className="mx-auto max-w-6xl px-5 pt-section">
          <div className="flex items-end justify-between gap-4">
            <h2 id="new-heading" className="font-heading text-3xl">
              New on the market
            </h2>
            <Link href="/search" className="shrink-0">
              See all homes
            </Link>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((l) => (
              <ListingCard key={l.id} listing={l} config={config} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="areas-heading" className="mx-auto max-w-6xl px-5 pt-section">
        <h2 id="areas-heading" className="font-heading text-3xl">
          Areas
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {config.areas.map((area) => (
            <li key={area.slug}>
              <Link
                href={`/search?area=${area.slug}`}
                className="flex min-h-12 items-center justify-between rounded-theme border border-line bg-surface px-4 py-3 text-ink no-underline hover:border-accent"
              >
                <span>{area.name}</span>
                {areaCounts[area.slug] ? (
                  <span className="text-sm text-muted">{areaCounts[area.slug]} for sale</span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {team.length > 0 ? (
        <section aria-labelledby="team-heading" className="mx-auto max-w-6xl px-5 pt-section">
          <div className="flex items-end justify-between gap-4">
            <h2 id="team-heading" className="font-heading text-3xl">
              Team
            </h2>
            <Link href="/team" className="shrink-0">
              Meet the team
            </Link>
          </div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((person) => (
              <li key={person.name}>
                <p className="font-heading text-xl">{person.name}</p>
                {person.title ? <p className="text-muted">{person.title}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="contact-heading" className="mx-auto max-w-6xl px-5 pt-section">
        <div className="rounded-theme bg-surface p-8 md:p-12">
          <h2 id="contact-heading" className="font-heading text-3xl">
            Talk to us
          </h2>
          <p className="mt-4 max-w-2xl">
            Call <a href={telHref(config.contact.phone)}>{config.contact.phone}</a>
            {config.contact.email ? (
              <>
                {" "}
                or email <a href={`mailto:${config.contact.email}`}>{config.contact.email}</a>
              </>
            ) : null}
            , or <Link href="/contact">send us a note</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
