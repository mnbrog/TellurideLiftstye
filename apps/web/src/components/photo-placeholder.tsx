import { seededRandom } from "@realtor/mls";

/**
 * Neutral generated artwork standing in for listing photos until the MLS feed
 * (M1) brings real ones. Never a scraped photo.
 */
export function PhotoPlaceholder({
  seed,
  label = "Sample photo",
  className = "",
}: {
  seed: string;
  label?: string;
  className?: string;
}) {
  const rand = seededRandom(seed);
  const hue = 190 + Math.floor(rand() * 40);
  const ridge = (base: number, rough: number) => {
    const pts: string[] = [];
    for (let x = 0; x <= 400; x += 25) pts.push(`${x},${Math.round(base - rand() * rough)}`);
    return `M0,300 L${pts.join(" L")} L400,300 Z`;
  };
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className={`block h-full w-full ${className}`}
    >
      <defs>
        <linearGradient id={`sky-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 35% 78%)`} />
          <stop offset="1" stopColor={`hsl(${hue + 10} 30% 90%)`} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#sky-${seed})`} />
      <path d={ridge(150, 90)} fill={`hsl(${hue} 14% 62%)`} />
      <path d={ridge(200, 60)} fill={`hsl(${hue - 60} 18% 42%)`} />
      <path d={ridge(250, 30)} fill={`hsl(${hue - 80} 20% 28%)`} />
    </svg>
  );
}
