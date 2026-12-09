export function initials(name: string): string {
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

/** Stand-in for a headshot until the team's photos arrive. */
export function Initials({ name, size = "size-20" }: { name: string; size?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-accent font-heading text-2xl text-paper`}
    >
      {initials(name)}
    </div>
  );
}
