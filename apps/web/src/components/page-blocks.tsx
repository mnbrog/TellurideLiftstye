import type { ReactNode } from "react";
import type { TenantConfig } from "@realtor/config";
import { JsonLd } from "@/components/json-ld";
import { RidgeArt, tone } from "@/components/ridge-art";
import { PhoneIcon } from "@/components/site-header";
import { Photo, PhotoCredit } from "@/components/ui/photo";
import { ButtonLink, Container, Eyebrow, cx } from "@/components/ui/primitives";
import { telHref } from "@/lib/format";
import type { TenantPhoto } from "@/lib/tenant-types";

/*
 * Building blocks shared by the content pages (areas, team, buying, selling,
 * about, contact). All copy comes in as props from tenant config and seed.
 */

/** A full-bleed photo hero. Use with <SiteShell overlay>. */
export function PhotoHero({
  photo,
  eyebrow,
  title,
  lede,
  children,
  short = false,
}: {
  photo: TenantPhoto;
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
  short?: boolean;
}) {
  return (
    <section
      className={cx(
        "relative isolate flex items-end overflow-hidden bg-ink text-paper",
        short ? "min-h-[68svh] md:min-h-[72svh]" : "min-h-[82svh] md:min-h-[88svh]",
      )}
    >
      <Photo photo={photo} sizes="100vw" priority imgClassName="animate-settle" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/45 to-ink/25"
      />
      <Container className="relative pt-36 pb-14 md:pb-20">
        {eyebrow ? (
          <Eyebrow onInk rule className="animate-rise">
            {eyebrow}
          </Eyebrow>
        ) : null}
        <h1 className="animate-rise mt-6 max-w-5xl font-heading text-[clamp(2.75rem,7.2vw,6.75rem)] leading-[0.96] tracking-[-0.01em]">
          {title}
        </h1>
        {lede ? (
          <p className="animate-rise mt-6 max-w-2xl text-lg leading-relaxed text-paper/85 md:text-xl">
            {lede}
          </p>
        ) : null}
        {children}
      </Container>
      <PhotoCredit
        photo={photo}
        onInk
        className="absolute right-5 bottom-4 sm:right-8 lg:right-12"
      />
    </section>
  );
}

/** The quiet header for pages without a photo. Use with a plain <SiteShell>. */
export function PaperHero({
  seed,
  eyebrow,
  title,
  lede,
  children,
}: {
  seed: string;
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-line">
      <RidgeArt
        seed={seed}
        fills={[
          tone("--color-stone", "--color-paper", 45),
          tone("--color-stone", "--color-paper", 75),
        ]}
        className="absolute inset-x-0 bottom-0 -z-10 h-32 w-full opacity-70 md:h-44"
      />
      <Container className="pt-14 pb-20 md:pt-20 md:pb-28">
        {eyebrow ? <Eyebrow rule>{eyebrow}</Eyebrow> : null}
        <h1 className="mt-6 max-w-4xl font-heading text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.98]">
          {title}
        </h1>
        {lede ? (
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">{lede}</p>
        ) : null}
        {children}
      </Container>
    </section>
  );
}

/** Numbered steps with large numerals. */
export function Steps({
  steps,
  heading,
  id,
}: {
  steps: { title: string; body: string }[];
  heading: string;
  id: string;
}) {
  if (!steps.length) return null;
  return (
    <section aria-labelledby={id} className="pt-section">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2
              id={id}
              className="font-heading text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] lg:sticky lg:top-32"
            >
              {heading}
            </h2>
          </div>
          <ol className="lg:col-span-8">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="reveal grid grid-cols-[3.5rem_1fr] gap-x-4 border-t border-line py-8 md:grid-cols-[6rem_1fr] md:py-10"
              >
                <span
                  aria-hidden="true"
                  className="font-heading text-4xl leading-none text-accent tabular-nums md:text-6xl"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-heading text-2xl leading-tight md:text-3xl">{s.title}</h3>
                  <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}

/** Two to four titled points in a row. */
export function Highlights({
  heading,
  items,
  id,
  onInk = false,
}: {
  heading: string;
  items: { title: string; body: string }[];
  id: string;
  onInk?: boolean;
}) {
  if (!items.length) return null;
  return (
    <section
      aria-labelledby={id}
      className={cx(onInk ? "mt-section bg-ink py-section text-paper" : "pt-section")}
    >
      <Container>
        <h2 id={id} className={cx("eyebrow", onInk ? "text-accent-on-ink" : "text-accent")}>
          {heading}
        </h2>
        <ul
          className={cx(
            "mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2",
            items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
          )}
        >
          {items.map((h) => (
            <li
              key={h.title}
              className={cx("reveal border-t pt-6", onInk ? "border-paper/20" : "border-line")}
            >
              <h3 className="font-heading text-[1.75rem] leading-tight">{h.title}</h3>
              <p className={cx("mt-3 leading-relaxed", onInk ? "text-paper/80" : "text-muted")}>
                {h.body}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** Questions as native disclosure widgets, plus FAQPage structured data. */
export function Faq({
  items,
  heading = "Questions people ask",
  id,
}: {
  items: { question: string; answer: string }[];
  heading?: string;
  id: string;
}) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id} className="pt-section">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }}
      />
      <Container>
        <div className="grid gap-10 lg:grid-cols-12">
          <h2
            id={id}
            className="font-heading text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] lg:col-span-4"
          >
            {heading}
          </h2>
          <div className="border-b border-line lg:col-span-8">
            {items.map((f) => (
              <details key={f.question} className="faq group border-t border-line">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium md:text-xl">
                  {f.question}
                  <span aria-hidden="true" className="faq-icon relative size-4 shrink-0" />
                </summary>
                <p className="max-w-2xl pb-7 text-lg leading-relaxed text-muted">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Paragraph sections with a heading on the left. */
export function ProseSections({ sections }: { sections: { heading: string; body: string[] }[] }) {
  if (!sections.length) return null;
  return (
    <Container className="pt-section">
      <div className="grid gap-16">
        {sections.map((s) => (
          <section
            key={s.heading}
            className="reveal grid gap-6 border-t border-line pt-10 lg:grid-cols-12"
          >
            <h2 className="font-heading text-3xl leading-tight md:text-4xl lg:col-span-4">
              {s.heading}
            </h2>
            <div className="space-y-5 lg:col-span-7 lg:col-start-6">
              {s.body.map((p, i) => (
                <p
                  key={i}
                  className={cx(
                    "leading-relaxed",
                    i === 0 ? "text-xl md:text-[1.375rem]" : "text-lg text-muted",
                  )}
                >
                  {p}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Container>
  );
}

/** The dark call-to-action band at the foot of content pages. */
export function ContactBand({
  config,
  title,
  body,
  slug,
  action = { href: "/contact", label: "Send us a note" },
  id,
  children,
}: {
  id?: string;
  config: TenantConfig;
  title: ReactNode;
  body: ReactNode;
  slug: string;
  action?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      className="relative isolate mt-section scroll-mt-20 overflow-hidden bg-ink text-paper"
    >
      <RidgeArt
        seed={`${slug}-band`}
        className="absolute inset-x-0 bottom-0 -z-10 h-40 w-full opacity-60 md:h-56"
        fills={[
          tone("--t-color-accent", "--t-color-ink", 18),
          tone("--t-color-accent", "--t-color-ink", 28),
        ]}
      />
      <Container className="grid gap-12 py-section lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 className="font-heading text-[clamp(2.25rem,5vw,4.5rem)] leading-[1]">{title}</h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-paper/80">{body}</p>
          {children ? null : (
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href={action.href} tone="dark">
                {action.label}
              </ButtonLink>
              <a
                href={telHref(config.contact.phone)}
                className="inline-flex min-h-12 items-center gap-2 rounded-theme border border-paper/40 px-6 text-sm font-medium text-paper no-underline transition-colors hover:border-paper hover:bg-paper/10"
              >
                <PhoneIcon className="size-4" /> {config.contact.phone}
              </a>
            </div>
          )}
        </div>
        {children ? <div className="lg:col-span-5 lg:col-start-8">{children}</div> : null}
      </Container>
    </section>
  );
}

/** Client quotes: one large, the rest in two columns, on a dark band. */
export function Testimonials({
  items,
  slug,
  heading = "What clients say",
}: {
  items: { quote: string; name: string }[];
  slug: string;
  heading?: string;
}) {
  const [lead, ...rest] = items;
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
          {heading}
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
