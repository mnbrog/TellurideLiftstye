import type { TenantConfig } from "@realtor/config";
import { getPreset, type ThemePreset } from "@realtor/themes";
import type { HomeSeed, TeamSeed } from "@realtor/config";
import type { Tenant, TenantImages } from "@/lib/tenant-types";
import { Logo } from "@/components/logo";
import { initials, telHref } from "@/lib/format";
import { RidgeArt, tone } from "@/components/ridge-art";
import { PhoneIcon } from "@/components/site-header";

/**
 * The home page. Search, featured listings and the map arrive in M2, and
 * realtor-edited content replaces the seed in M3. Every section after the
 * hero is left out when its content is empty, so a new realtor's page never
 * shows a blank block.
 */
export function HomePage({ tenant }: { tenant: Tenant }) {
  const { config, home, team, images } = tenant;
  const preset = getPreset(config.theme.preset);

  return (
    <main id="main">
      {preset.hero === "full-bleed" ? (
        <FullBleedHero config={config} home={home} />
      ) : (
        <SplitHero config={config} home={home} />
      )}
      <Proof config={config} home={home} images={images} />
      <Intro config={config} home={home} />
      <Services home={home} />
      <Areas config={config} />
      <Team team={team} preset={preset} />
      <Testimonials home={home} slug={config.slug} />
      <Contact config={config} />
    </main>
  );
}

/* ------------------------------------------------------------------ hero */

function HeroText({
  config,
  home,
  onInk,
}: {
  config: TenantConfig;
  home: HomeSeed;
  onInk: boolean;
}) {
  return (
    <>
      {config.tagline ? (
        <p
          className={`eyebrow flex animate-rise items-center gap-3 ${onInk ? "text-accent-on-ink" : "text-accent"}`}
        >
          <span aria-hidden="true" className="h-px w-10 bg-current" />
          {config.tagline}
        </p>
      ) : null}
      <h1
        className={`mt-6 animate-rise font-heading leading-[0.98] [animation-delay:80ms] ${
          onInk ? "text-[clamp(3rem,9vw,7.25rem)]" : "text-[clamp(2.75rem,6.5vw,5rem)]"
        }`}
      >
        {home.hero.heading}
      </h1>
      {home.hero.subheading ? (
        <p
          className={`mt-6 max-w-xl animate-rise text-lg leading-relaxed [animation-delay:160ms] md:text-xl ${
            onInk ? "text-paper/85" : "text-muted"
          }`}
        >
          {home.hero.subheading}
        </p>
      ) : null}
      <div className="mt-10 flex animate-rise flex-wrap gap-3 [animation-delay:240ms]">
        <a
          href="#contact"
          className={`inline-flex min-h-12 items-center rounded-theme px-6 text-sm font-medium no-underline transition-[filter,background-color] duration-200 ${
            onInk
              ? "bg-paper text-ink hover:bg-paper/90"
              : "bg-accent text-paper hover:brightness-110"
          }`}
        >
          Tell us what you&rsquo;re looking for
        </a>
        <a
          href={telHref(config.contact.phone)}
          className={`inline-flex min-h-12 items-center gap-2 rounded-theme border px-6 text-sm font-medium no-underline transition-colors duration-200 ${
            onInk
              ? "border-paper/40 text-paper hover:border-paper hover:bg-paper/10"
              : "border-line text-ink hover:border-ink"
          }`}
        >
          <PhoneIcon />
          {config.contact.phone}
        </a>
      </div>
    </>
  );
}

/** Editorial: a dark band with the realtor's ridgeline fading into the page. */
function FullBleedHero({ config, home }: { config: TenantConfig; home: HomeSeed }) {
  return (
    <section data-hero="full-bleed" className="relative isolate overflow-hidden bg-ink text-paper">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(120% 80% at 85% 0%, ${tone("--t-color-accent-on-ink", "--t-color-ink", 32)}, transparent 60%), radial-gradient(80% 60% at 0% 30%, ${tone("--t-color-accent", "--t-color-ink", 22)}, transparent 70%)`,
        }}
      />
      <RidgeArt
        seed={config.slug}
        className="absolute inset-x-0 bottom-0 -z-10 h-52 w-full sm:h-72 lg:h-96"
        fills={[
          tone("--t-color-accent-on-ink", "--t-color-ink", 26),
          tone("--t-color-accent", "--t-color-ink", 40),
          tone("--t-color-ink", "--t-color-accent", 82),
          "var(--t-color-paper)",
        ]}
      />
      <div className="mx-auto max-w-7xl px-5 pt-20 pb-52 sm:px-8 sm:pt-28 sm:pb-72 lg:pt-36 lg:pb-96">
        <HeroText config={config} home={home} onInk />
      </div>
    </section>
  );
}

/** Modern: text beside a framed ridgeline card. */
function SplitHero({ config, home }: { config: TenantConfig; home: HomeSeed }) {
  return (
    <section
      data-hero="split"
      className="mx-auto grid max-w-7xl gap-10 px-5 pt-14 pb-6 sm:px-8 md:grid-cols-[1.1fr_1fr] md:items-center md:pt-20 lg:gap-16"
    >
      <div>
        <HeroText config={config} home={home} onInk={false} />
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-theme bg-accent shadow-[0_30px_60px_-30px_rgb(0_0_0/0.45)] md:aspect-[4/5]">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${tone("--t-color-accent", "--t-color-paper", 55)}, var(--t-color-accent))`,
          }}
        />
        <RidgeArt
          seed={config.slug}
          className="absolute inset-x-0 bottom-0 h-3/4 w-full"
          fills={[
            tone("--t-color-accent", "--t-color-paper", 70),
            tone("--t-color-accent", "--t-color-ink", 75),
            tone("--t-color-ink", "--t-color-accent", 55),
            tone("--t-color-ink", "--t-color-accent", 85),
          ]}
        />
        <p className="absolute top-5 left-5 eyebrow rounded-theme bg-paper/90 px-3 py-2 text-ink">
          {config.region.city}, {config.region.state}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ proof strip */

function Proof({
  config,
  home,
  images,
}: {
  config: TenantConfig;
  home: HomeSeed;
  images?: TenantImages;
}) {
  // A full logo lockup says the same as the credentials line, so it replaces it.
  const lockup = images?.logoLockup && config.logo?.lockup ? images.logoLockup : undefined;
  if (home.stats.length === 0 && home.credentials.length === 0 && !lockup) return null;
  return (
    <section aria-label="At a glance" className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 md:pt-8">
      {home.stats.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-t border-line pt-10 sm:grid-cols-3 sm:gap-x-10">
          {home.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse gap-2">
              <dt className="text-sm text-muted">{s.label}</dt>
              <dd className="font-heading text-4xl leading-none tabular-nums sm:text-5xl md:text-6xl">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {lockup && config.logo?.lockup ? (
        <div className="mt-10 border-y border-line py-8 md:py-10">
          <Logo
            image={lockup}
            alt={config.logo.lockup.alt}
            className="mx-auto h-auto w-full max-w-md md:max-w-xl"
          />
        </div>
      ) : home.credentials.length > 0 ? (
        <ul className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-4 text-sm text-muted">
          {home.credentials.map((c, i) => (
            <li key={c} className="flex items-center gap-4">
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className="hidden size-1 rounded-full bg-accent sm:block"
                />
              ) : null}
              {c}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/* ----------------------------------------------------------------- intro */

function Intro({ config, home }: { config: TenantConfig; home: HomeSeed }) {
  if (!home.intro) return null;
  return (
    <section
      aria-labelledby="about-heading"
      className="mx-auto grid max-w-7xl gap-6 px-5 pt-section sm:px-8 md:grid-cols-12"
    >
      <h2 id="about-heading" className="eyebrow text-accent md:col-span-3 md:pt-3">
        About {config.name}
      </h2>
      <p className="font-heading text-2xl leading-snug md:col-span-9 md:text-4xl md:leading-[1.25]">
        {home.intro}
      </p>
    </section>
  );
}

/* -------------------------------------------------------------- services */

function Services({ home }: { home: HomeSeed }) {
  if (home.services.length === 0) return null;
  return (
    <section aria-labelledby="services-heading" className="mt-section bg-sunken">
      <div className="mx-auto max-w-7xl px-5 py-section sm:px-8">
        <h2 id="services-heading" className="font-heading text-3xl md:text-5xl">
          How we work
        </h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
          {home.services.map((s, i) => (
            <li key={s.title} className="border-t border-ink/20 pt-6">
              <p aria-hidden="true" className="eyebrow text-accent tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 font-heading text-2xl">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- areas */

function Areas({ config }: { config: TenantConfig }) {
  const count = config.areas.length;
  return (
    <section
      id="areas"
      aria-labelledby="areas-heading"
      className="mx-auto max-w-7xl px-5 pt-section sm:px-8"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 id="areas-heading" className="font-heading text-3xl md:text-5xl">
          Where we work
        </h2>
        <p className="text-muted">
          {count === 1
            ? `${config.areas[0]!.name}, ${config.region.state}`
            : `${count} areas in and around ${config.region.city}`}
        </p>
      </div>
      <ol className="mt-10 grid border-t border-line sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
        {config.areas.map((area, i) => (
          <li
            key={area.slug}
            className="flex items-baseline gap-4 border-b border-line py-4 font-heading text-xl"
          >
            <span
              aria-hidden="true"
              className="w-6 shrink-0 font-body text-xs text-accent tabular-nums"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            {area.name}
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ team */

function Team({ team, preset }: { team: TeamSeed; preset: ThemePreset }) {
  if (team.length === 0) return null;
  const raised = preset.card === "raised";
  return (
    <section
      id="team"
      aria-labelledby="team-heading"
      className="mx-auto max-w-7xl px-5 pt-section sm:px-8"
    >
      <h2 id="team-heading" className="font-heading text-3xl md:text-5xl">
        The team
      </h2>
      <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {team.map((person) => (
          <li
            key={person.name}
            className={raised ? "rounded-theme border border-line bg-surface p-5 shadow-sm" : ""}
          >
            {/* Stands in for a headshot until photos arrive (OPEN_QUESTIONS #15). */}
            <div
              aria-hidden="true"
              className="flex aspect-[16/9] items-end rounded-theme bg-sunken p-5"
            >
              <span className="font-heading text-6xl leading-none text-accent/80">
                {initials(person.name)}
              </span>
            </div>
            <h3 className="mt-5 font-heading text-2xl">{person.name}</h3>
            {person.title ? <p className="mt-1 text-sm text-muted">{person.title}</p> : null}
            {person.bio ? <p className="mt-3 leading-relaxed">{person.bio}</p> : null}
            {person.phone || person.license ? (
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                {person.phone ? (
                  <a href={telHref(person.phone)} className="min-h-6">
                    {person.phone}
                  </a>
                ) : null}
                {person.license ? <span>License {person.license}</span> : null}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------- testimonials */

function Testimonials({ home, slug }: { home: HomeSeed; slug: string }) {
  const [lead, ...rest] = home.testimonials;
  if (!lead) return null;
  return (
    <section
      aria-labelledby="clients-heading"
      className="relative isolate mt-section overflow-hidden bg-ink text-paper"
    >
      <RidgeArt
        seed={`${slug}-quotes`}
        className="absolute inset-x-0 bottom-0 -z-10 h-40 w-full opacity-60 md:h-56"
        fills={[
          tone("--t-color-accent", "--t-color-ink", 18),
          tone("--t-color-accent", "--t-color-ink", 28),
        ]}
      />
      <div className="mx-auto max-w-7xl px-5 py-section sm:px-8">
        <h2 id="clients-heading" className="eyebrow text-accent-on-ink">
          What clients say
        </h2>
        <figure className="mt-8 max-w-5xl">
          <blockquote className="font-heading text-2xl leading-snug md:text-[2.75rem] md:leading-[1.2]">
            <span aria-hidden="true" className="mr-1 text-accent-on-ink">
              &ldquo;
            </span>
            {lead.quote}
            <span aria-hidden="true" className="text-accent-on-ink">
              &rdquo;
            </span>
          </blockquote>
          <figcaption className="mt-6 text-sm text-paper/80">{lead.name}</figcaption>
        </figure>
        {rest.length > 0 ? (
          <div className="mt-16 grid gap-10 border-t border-paper/20 pt-10 md:grid-cols-2">
            {rest.map((t) => (
              <figure key={t.name}>
                <blockquote className="text-lg leading-relaxed text-paper/90">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-4 text-sm text-paper/80">{t.name}</figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- contact */

function Contact({ config }: { config: TenantConfig }) {
  const office = config.brokerage.office;
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="mx-auto max-w-7xl px-5 pt-section sm:px-8"
    >
      <div className="grid gap-10 border-t border-line pt-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <h2 id="contact-heading" className="font-heading text-4xl md:text-6xl">
            Talk to us
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            Tell us what you&rsquo;re looking for, or what you&rsquo;d like to sell. A person on the
            team will answer.
          </p>
        </div>
        <div className="space-y-6 md:col-span-5 md:pt-3">
          <div>
            <p className="eyebrow text-muted">Call</p>
            <a
              href={telHref(config.contact.phone)}
              className="mt-2 inline-block font-heading text-3xl text-ink no-underline decoration-accent decoration-1 underline-offset-8 hover:underline md:text-4xl"
            >
              {config.contact.phone}
            </a>
          </div>
          {config.contact.email ? (
            <div>
              <p className="eyebrow text-muted">Email</p>
              <a href={`mailto:${config.contact.email}`} className="mt-2 inline-block text-lg">
                {config.contact.email}
              </a>
            </div>
          ) : null}
          {office ? (
            <div>
              <p className="eyebrow text-muted">Office</p>
              <address className="mt-2 leading-relaxed not-italic">
                {office.street}
                <br />
                {office.city}, {office.region} {office.postalCode}
              </address>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
