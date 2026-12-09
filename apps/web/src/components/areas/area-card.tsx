import Link from "next/link";
import { RidgeArt, tone } from "@/components/ridge-art";
import { Photo } from "@/components/ui/photo";
import { Arrow, cx } from "@/components/ui/primitives";
import { formatNumber } from "@/lib/format";
import { getPhoto } from "@/lib/tenant-model";
import type { Area, Tenant } from "@/lib/tenant-types";

/** An area as a tall photo card with its name, tagline, elevation and home count. */
export function AreaCard({
  tenant,
  area,
  homes,
  sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw",
  large = false,
  headingLevel = 3,
}: {
  tenant: Tenant;
  area: Area;
  homes?: number;
  sizes?: string;
  large?: boolean;
  headingLevel?: 2 | 3;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const photo = getPhoto(tenant, area.guide?.hero);
  return (
    <article className="group relative">
      <div
        className={cx(
          "relative overflow-hidden rounded-theme bg-ink text-paper",
          large ? "aspect-[4/5] md:aspect-[16/11]" : "aspect-[4/5]",
        )}
      >
        {photo ? (
          <Photo photo={photo} sizes={sizes} imgClassName="zoom-on-hover" />
        ) : (
          <RidgeArt
            seed={area.slug}
            fills={[
              tone("--t-color-accent", "--t-color-ink", 30),
              tone("--t-color-accent", "--t-color-ink", 50),
            ]}
            className="absolute inset-x-0 bottom-0 h-2/3 w-full"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
          {area.elevationFt ? (
            <p className="eyebrow text-paper/85">{formatNumber(area.elevationFt)} ft</p>
          ) : null}
          <H
            className={cx(
              "mt-2 font-heading leading-[1.02]",
              large ? "text-[clamp(2rem,4vw,3.5rem)]" : "text-[2rem]",
            )}
          >
            <Link
              href={`/areas/${area.slug}`}
              className="text-paper no-underline after:absolute after:inset-0 after:rounded-theme focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent"
            >
              {area.name}
            </Link>
          </H>
          {area.guide?.tagline ? (
            <p className="serif-italic mt-1.5 text-lg text-paper/90">{area.guide.tagline}</p>
          ) : null}
          <p className="mt-4 flex items-center gap-2 text-sm font-medium text-paper/90">
            {homes != null
              ? `${homes} ${homes === 1 ? "home" : "homes"} for sale`
              : "Read the guide"}
            <Arrow />
          </p>
        </div>
      </div>
    </article>
  );
}
