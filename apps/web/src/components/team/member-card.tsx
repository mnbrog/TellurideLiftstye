import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { Arrow, cx } from "@/components/ui/primitives";
import { initials } from "@/lib/format";
import { getPhoto } from "@/lib/tenant-model";
import type { TeamMember, Tenant } from "@/lib/tenant-types";

/**
 * A team member's headshot, or a monogram tile until there is one. The parent
 * sets the size; this fills it.
 */
export function Portrait({
  tenant,
  member,
  sizes,
  priority = false,
  className,
}: {
  tenant: Tenant;
  member: TeamMember;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const photo = getPhoto(tenant, member.photo);
  return (
    <div className={cx("relative overflow-hidden rounded-theme bg-sunken", className)}>
      {photo ? (
        <Photo
          photo={{ ...photo, alt: photo.alt || member.name }}
          sizes={sizes}
          priority={priority}
          imgClassName="zoom-on-hover"
        />
      ) : (
        <div aria-hidden="true" className="monogram absolute inset-0 flex items-end p-[8%]">
          <span className="font-heading text-[clamp(4rem,9vw,7.5rem)] leading-none text-accent/80">
            {initials(member.name)}
          </span>
        </div>
      )}
    </div>
  );
}

/** A team member as a portrait card linking to their profile. */
export function MemberCard({
  tenant,
  member,
  compact = false,
  headingLevel = 3,
}: {
  tenant: Tenant;
  member: TeamMember;
  compact?: boolean;
  headingLevel?: 2 | 3;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="group relative">
      <Portrait
        tenant={tenant}
        member={member}
        className={compact ? "aspect-[4/3]" : "aspect-[4/3] sm:aspect-[4/5]"}
        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
      />
      <H
        className={cx(
          "font-heading leading-tight",
          compact ? "mt-4 text-2xl" : "mt-5 text-[1.75rem]",
        )}
      >
        <Link
          href={`/team/${member.slug}`}
          className="text-ink no-underline after:absolute after:inset-0 after:rounded-theme focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent"
        >
          {member.name}
        </Link>
      </H>
      {member.title ? <p className="eyebrow mt-2 text-muted">{member.title}</p> : null}
      {!compact && member.bio ? (
        <p className="mt-4 max-w-md leading-relaxed text-ink/85">{member.bio}</p>
      ) : null}
      {!compact ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-accent">
          Profile and contact <Arrow />
        </p>
      ) : null}
    </article>
  );
}
