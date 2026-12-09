import type { Tenant } from "@/lib/tenant-types";
import { getPreset } from "@realtor/themes";
import { telHref } from "@/lib/format";

/**
 * The M0 home page shell. Search, featured listings and the map arrive in M2,
 * and realtor-edited content replaces the seed in M3.
 */
export function HomePage({ tenant }: { tenant: Tenant }) {
  const { config, home, team } = tenant;
  const preset = getPreset(config.theme.preset);

  return (
    <main>
      <section
        data-hero={preset.hero}
        className={
          preset.hero === "full-bleed"
            ? "bg-ink text-paper"
            : "mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2 md:items-center"
        }
      >
        <div
          className={preset.hero === "full-bleed" ? "mx-auto max-w-6xl px-5 py-24 md:py-32" : ""}
        >
          {config.tagline ? (
            <p className="mb-3 text-sm tracking-wide uppercase opacity-80">{config.tagline}</p>
          ) : null}
          <h1 className="font-heading text-4xl leading-tight md:text-6xl">{home.hero.heading}</h1>
          {home.hero.subheading ? (
            <p className="mt-5 max-w-2xl text-lg opacity-90">{home.hero.subheading}</p>
          ) : null}
        </div>
        {preset.hero === "split" ? (
          <div
            aria-hidden="true"
            className="hidden aspect-4/3 rounded-theme bg-accent opacity-15 md:block"
          />
        ) : null}
      </section>

      {home.intro ? (
        <section className="mx-auto max-w-3xl px-5 pt-section">
          <p className="text-xl leading-relaxed">{home.intro}</p>
        </section>
      ) : null}

      <section aria-labelledby="areas-heading" className="mx-auto max-w-6xl px-5 pt-section">
        <h2 id="areas-heading" className="font-heading text-3xl">
          Areas
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {config.areas.map((area) => (
            <li key={area.slug} className="rounded-theme border border-line bg-surface px-4 py-3">
              {area.name}
            </li>
          ))}
        </ul>
      </section>

      {team.length > 0 ? (
        <section aria-labelledby="team-heading" className="mx-auto max-w-6xl px-5 pt-section">
          <h2 id="team-heading" className="font-heading text-3xl">
            Team
          </h2>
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
        <h2 id="contact-heading" className="font-heading text-3xl">
          Talk to us
        </h2>
        <p className="mt-4">
          Call <a href={telHref(config.contact.phone)}>{config.contact.phone}</a>
          {config.contact.email ? (
            <>
              {" "}
              or email <a href={`mailto:${config.contact.email}`}>{config.contact.email}</a>
            </>
          ) : null}
          .
        </p>
      </section>
    </main>
  );
}
