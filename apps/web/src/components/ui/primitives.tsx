import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/*
 * The design system's smallest pieces. Everything reads theme tokens
 * (bg-ink, text-accent, font-heading, rounded-theme…), never raw colors.
 */

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** The page grid: full width up to 90rem, with side margins that grow with the screen. */
export function Container({
  className,
  children,
  as: Tag = "div",
  ...rest
}: { as?: "div" | "section" | "header" | "footer" | "nav" } & ComponentProps<"div">) {
  return (
    <Tag className={cx("mx-auto w-full max-w-[90rem] px-5 sm:px-8 lg:px-12", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Small uppercase label above a heading. */
export function Eyebrow({
  children,
  className,
  onInk = false,
  rule = false,
}: {
  children: ReactNode;
  className?: string;
  onInk?: boolean;
  rule?: boolean;
}) {
  return (
    <p
      className={cx(
        "eyebrow flex items-center gap-3",
        onInk ? "text-accent-on-ink" : "text-accent",
        className,
      )}
    >
      {rule ? <span aria-hidden="true" className="h-px w-8 bg-current" /> : null}
      {children}
    </p>
  );
}

type ButtonVariant = "solid" | "outline" | "quiet";
type ButtonTone = "light" | "dark";

/** Shared button styles, for <Link>, <a> and <button>. */
export function buttonClass(
  variant: ButtonVariant = "solid",
  tone: ButtonTone = "light",
  extra?: string,
): string {
  const base =
    "group/btn inline-flex min-h-12 items-center justify-center gap-2 rounded-theme px-6 text-sm font-medium tracking-[0.01em] no-underline transition-[background-color,color,border-color,filter] duration-300 ease-out-soft disabled:cursor-not-allowed disabled:opacity-60";
  const styles: Record<ButtonTone, Record<ButtonVariant, string>> = {
    light: {
      solid: "bg-ink text-paper hover:bg-accent",
      outline: "border border-ink/25 text-ink hover:border-ink",
      quiet:
        "px-0 text-ink underline decoration-ink/30 underline-offset-[6px] hover:decoration-ink",
    },
    dark: {
      solid: "bg-paper text-ink hover:bg-accent-on-ink",
      outline: "border border-paper/40 text-paper hover:border-paper hover:bg-paper/10",
      quiet:
        "px-0 text-paper underline decoration-paper/40 underline-offset-[6px] hover:decoration-paper",
    },
  };
  return cx(base, styles[tone][variant], extra);
}

export function ButtonLink({
  href,
  variant,
  tone,
  className,
  children,
  ...rest
}: {
  href: string;
  variant?: ButtonVariant;
  tone?: ButtonTone;
} & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={buttonClass(variant, tone, className)} {...rest}>
      {children}
    </Link>
  );
}

/** A thin arrow that slides on hover of the nearest `group`. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      className={cx(
        "size-4 transition-transform duration-300 ease-out-soft group-hover:translate-x-1 group-hover/btn:translate-x-1",
        className,
      )}
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

/** Heading block used at the top of most sections. */
export function SectionHeader({
  eyebrow,
  title,
  intro,
  action,
  id,
  onInk = false,
  className,
  level = 2,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  action?: ReactNode;
  id?: string;
  onInk?: boolean;
  className?: string;
  level?: 1 | 2;
}) {
  const H = level === 1 ? "h1" : "h2";
  return (
    <div className={cx("grid gap-6 md:grid-cols-12 md:items-end", className)}>
      <div className="md:col-span-8">
        {eyebrow ? (
          <Eyebrow onInk={onInk} rule className="mb-5">
            {eyebrow}
          </Eyebrow>
        ) : null}
        <H id={id} className="font-heading text-[clamp(2rem,4.2vw,3.75rem)] leading-[1.04]">
          {title}
        </H>
        {intro ? (
          <p
            className={cx(
              "mt-5 max-w-2xl text-lg leading-relaxed",
              onInk ? "text-paper/80" : "text-muted",
            )}
          >
            {intro}
          </p>
        ) : null}
      </div>
      {action ? <div className="md:col-span-4 md:justify-self-end">{action}</div> : null}
    </div>
  );
}

/** A labelled value, used for listing facts and area facts. */
export function Fact({
  label,
  value,
  className,
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-1.5 border-t border-line pt-4", className)}>
      <dt className="eyebrow text-muted">{label}</dt>
      <dd className="text-base leading-snug">{value}</dd>
    </div>
  );
}
