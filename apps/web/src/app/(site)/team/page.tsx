import type { Metadata } from "next";
import Link from "next/link";
import { Initials } from "@/components/initials";
import { requireTenant } from "@/lib/require-tenant";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const { config, team, home } = await requireTenant();
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="font-heading text-4xl">Team</h1>
      <p className="mt-4 max-w-2xl text-lg">
        {config.name}, with {config.brokerage.name}. We work as a team, so every client gets the
        whole team&apos;s knowledge and advice.
      </p>
      {team.length ? (
        <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/team/${p.slug}`}
                className="block h-full rounded-theme border border-line bg-surface p-6 text-ink no-underline hover:border-accent"
              >
                <Initials name={p.name} />
                <p className="mt-4 font-heading text-2xl">{p.name}</p>
                {p.title ? <p className="text-muted">{p.title}</p> : null}
                {p.phone ? <p className="mt-2 text-sm">{p.phone}</p> : null}
                {p.license ? <p className="text-sm text-muted">License {p.license}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8">Team profiles are coming soon.</p>
      )}

      {home.services.length ? (
        <section aria-labelledby="services-heading" className="mt-section">
          <h2 id="services-heading" className="font-heading text-3xl">
            How we work
          </h2>
          <ul className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {home.services.map((s) => (
              <li key={s.title}>
                <p className="font-heading text-xl">{s.title}</p>
                <p className="mt-2 text-muted">{s.text}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
