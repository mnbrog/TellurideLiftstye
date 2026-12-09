import type { TenantConfig } from "@realtor/config";
import { telHref } from "@/lib/format";

export function SiteHeader({ config }: { config: TenantConfig }) {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <a href="/" className="font-heading text-xl text-ink no-underline">
          {config.name}
        </a>
        <a
          href={telHref(config.contact.phone)}
          aria-label={`Call ${config.contact.phone}`}
          className="inline-flex min-h-11 shrink-0 items-center rounded-theme bg-accent px-4 text-sm font-medium whitespace-nowrap text-paper no-underline"
        >
          Call<span className="hidden sm:inline">&nbsp;{config.contact.phone}</span>
        </a>
      </div>
    </header>
  );
}
