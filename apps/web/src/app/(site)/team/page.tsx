import type { Metadata } from "next";
import Link from "next/link";
import { requireTenant } from "@/lib/require-tenant";

export const metadata: Metadata = { title: "Team" };

function initials(name: string): string {
  return name
    .replace(/"[^"]*"/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .filter((c): c is string => Boolean(c))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function TeamPage() {
  const { config, team } = await requireTenant();
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="font-heading text-4xl">Team</h1>
      <p className="mt-4 max-w-2xl text-lg">
        {config.name}, with {config.brokerage.name}.
      </p>
      {team.length ? (
        <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((p) => (
            <li key={p.name} className="rounded-theme border border-line bg-surface p-6">
              <div
                aria-hidden="true"
                className="flex size-20 items-center justify-center rounded-full bg-accent font-heading text-2xl text-paper"
              >
                {initials(p.name)}
              </div>
              <p className="mt-4 font-heading text-2xl">{p.name}</p>
              {p.title ? <p className="text-muted">{p.title}</p> : null}
              {p.license ? <p className="mt-2 text-sm text-muted">License {p.license}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8">Team profiles are coming soon.</p>
      )}
      <p className="mt-12">
        <Link href="/contact">Get in touch</Link>
      </p>
    </main>
  );
}
