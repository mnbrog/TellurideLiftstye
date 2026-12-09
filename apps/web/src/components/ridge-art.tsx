import { ridgePaths } from "@/lib/ridges";

const WIDTH = 1440;
const HEIGHT = 400;

/**
 * Decorative mountain ridgelines, drawn from the tenant's slug and colored
 * with theme tokens. Hidden from assistive tech. `fills` are CSS colors, back
 * layer first; one layer is drawn per fill.
 */
export function RidgeArt({
  seed,
  fills,
  className,
}: {
  seed: string;
  fills: string[];
  className?: string;
}) {
  const paths = ridgePaths(seed, { width: WIDTH, height: HEIGHT, layers: fills.length });
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} style={{ fill: fills[i] }} />
      ))}
    </svg>
  );
}

/** Mixes two theme colors in OKLab, for ridge layers. */
export const tone = (a: string, b: string, pctOfA: number) =>
  `color-mix(in oklab, var(${a}) ${pctOfA}%, var(${b}))`;
