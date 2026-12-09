import Image from "next/image";
import type { TenantPhoto } from "@/lib/tenant-types";
import { cx } from "@/components/ui/primitives";

/**
 * A library photo that fills its parent (the parent sets the size and aspect
 * ratio and must be `relative`). Always blur-up, AVIF/WebP via next/image,
 * lazy unless `priority`. `sizes` must describe the rendered width.
 */
export function Photo({
  photo,
  sizes,
  priority = false,
  className,
  imgClassName,
}: {
  photo: TenantPhoto;
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <div className={cx("absolute inset-0 overflow-hidden bg-stone", className)}>
      <Image
        src={photo.image}
        alt={photo.alt}
        fill
        sizes={sizes}
        placeholder="blur"
        preload={priority}
        loading={priority ? "eager" : "lazy"}
        quality={75}
        className={cx("object-cover", imgClassName)}
        style={photo.position ? { objectPosition: photo.position } : undefined}
      />
    </div>
  );
}

/** "Photo: Name, Unsplash", linked to the photographer and the source page. */
export function PhotoCredit({
  photo,
  onInk = false,
  className,
}: {
  photo: TenantPhoto;
  onInk?: boolean;
  className?: string;
}) {
  const link = cx("underline-offset-2 hover:underline", onInk ? "text-paper/85" : "text-muted");
  return (
    <p
      className={cx(
        "text-[0.6875rem] leading-tight",
        onInk ? "text-paper/85" : "text-muted",
        className,
      )}
    >
      {photo.caption ? <span>{photo.caption}. </span> : null}
      Photo:{" "}
      {photo.credit.url ? (
        <a href={photo.credit.url} className={link} rel="noopener noreferrer">
          {photo.credit.name}
        </a>
      ) : (
        photo.credit.name
      )}
      ,{" "}
      {photo.source.url ? (
        <a href={photo.source.url} className={link} rel="noopener noreferrer">
          {photo.source.name}
        </a>
      ) : (
        photo.source.name
      )}
    </p>
  );
}
