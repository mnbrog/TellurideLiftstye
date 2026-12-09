import Image, { type StaticImageData } from "next/image";

/**
 * A tenant logo. Served as the original file: logos are small, and lossy
 * re-encoding blurs their edges. Size it with the class: a height plus
 * w-auto, or a width plus h-auto. The width and height attributes reserve space.
 */
export function Logo({
  image,
  alt,
  className,
  preload = false,
}: {
  image: StaticImageData;
  alt: string;
  className?: string;
  preload?: boolean;
}) {
  return <Image src={image} alt={alt} unoptimized preload={preload} className={className} />;
}
