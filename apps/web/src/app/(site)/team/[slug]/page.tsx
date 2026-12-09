import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Initials } from "@/components/initials";
import { LeadForm } from "@/components/lead-form";
import { telHref } from "@/lib/format";
import { requireTenant } from "@/lib/require-tenant";

type Params = Promise<{ slug: string }>;

async function load(params: Params) {
  const tenant = await requireTenant();
  const { slug } = await params;
  const person = tenant.team.find((p) => p.slug === slug);
  if (!person) notFound();
  return { tenant, person };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { person, tenant } = await load(params);
  return {
    title: person.name,
    description:
      person.bio[0]?.slice(0, 160) ||
      `${person.name}, ${person.title ?? ""} at ${tenant.config.name}`,
  };
}

export default async function PersonPage({ params }: { params: Params }) {
  const { tenant, person } = await load(params);
  const { config } = tenant;
  const firstName = person.name.split(" ")[0];
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <p className="text-sm">
        <Link href="/team">← Team</Link>
      </p>
      <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="flex items-center gap-5">
            <Initials name={person.name} size="size-24" />
            <div>
              <h1 className="font-heading text-4xl">{person.name}</h1>
              {person.title ? <p className="text-lg text-muted">{person.title}</p> : null}
            </div>
          </div>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
            {person.phone ? (
              <div>
                <dt className="text-sm text-muted">Phone</dt>
                <dd>
                  <a href={telHref(person.phone)}>{person.phone}</a>
                </dd>
              </div>
            ) : null}
            {person.license ? (
              <div>
                <dt className="text-sm text-muted">Colorado license</dt>
                <dd>{person.license}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-sm text-muted">Brokerage</dt>
              <dd>{config.brokerage.name}</dd>
            </div>
          </dl>
          <div className="mt-8 max-w-prose space-y-4 text-lg leading-relaxed">
            {person.bio.length ? (
              person.bio.map((p, i) => <p key={i}>{p}</p>)
            ) : (
              <p className="text-muted">{firstName}&apos;s bio is coming soon.</p>
            )}
          </div>
        </div>
        <aside aria-labelledby="contact-person" className="lg:self-start">
          <div className="rounded-theme border border-line bg-surface p-6">
            <h2 id="contact-person" className="font-heading text-2xl">
              Contact {firstName}
            </h2>
            <div className="mt-5">
              <LeadForm
                kind="contact"
                consent={config.compliance.leadConsent}
                submitLabel={`Send to ${firstName}`}
                defaultMessage={`Hi ${firstName}, `}
              />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
