"use client";

import { useActionState } from "react";
import { submitLead } from "@/app/actions/lead";
import { interests, type LeadState } from "@/lib/leads";

/**
 * The one lead-form pattern (contact and showing requests). The consent text
 * comes from the tenant's config.
 */
export function LeadForm({
  kind,
  consent,
  listing,
  submitLabel,
  defaultMessage = "",
}: {
  kind: "contact" | "showing";
  consent: string;
  listing?: string;
  submitLabel: string;
  defaultMessage?: string;
}) {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-theme border border-line bg-surface p-5">
        <p className="font-heading text-xl">Thank you{state.name ? `, ${state.name}` : ""}.</p>
        <p className="mt-2">We&apos;ll be in touch soon.</p>
      </div>
    );
  }

  const errors = state.status === "error" ? state.errors : {};
  const field = "mt-1 min-h-11 w-full rounded-theme border border-line bg-paper px-3 text-ink";
  const id = (n: string) => `${kind}-${n}`;
  const err = (n: string) =>
    errors[n] ? (
      <p id={id(`${n}-error`)} className="mt-1 text-sm text-red-800">
        {errors[n]}
      </p>
    ) : null;
  const described = (n: string) => (errors[n] ? id(`${n}-error`) : undefined);

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="kind" value={kind} />
      {listing ? <input type="hidden" name="listing" value={listing} /> : null}
      <div aria-hidden="true" className="hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div>
        <label htmlFor={id("name")} className="text-sm font-medium">
          Name
        </label>
        <input
          id={id("name")}
          name="name"
          autoComplete="name"
          required
          className={field}
          aria-describedby={described("name")}
        />
        {err("name")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id("email")} className="text-sm font-medium">
            Email
          </label>
          <input
            id={id("email")}
            name="email"
            type="email"
            autoComplete="email"
            required
            className={field}
            aria-describedby={described("email")}
          />
          {err("email")}
        </div>
        <div>
          <label htmlFor={id("phone")} className="text-sm font-medium">
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={id("phone")}
            name="phone"
            type="tel"
            autoComplete="tel"
            className={field}
            aria-describedby={described("phone")}
          />
          {err("phone")}
        </div>
      </div>
      {kind === "contact" ? (
        <div>
          <label htmlFor={id("interest")} className="text-sm font-medium">
            I&apos;m interested in
          </label>
          <select id={id("interest")} name="interest" defaultValue="" className={field}>
            <option value="">Choose one</option>
            {interests.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </div>
      ) : null}
      <div>
        <label htmlFor={id("message")} className="text-sm font-medium">
          Message <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={id("message")}
          name="message"
          rows={4}
          defaultValue={defaultMessage}
          className={`${field} py-2`}
        />
      </div>
      <div className="flex gap-3">
        <input
          id={id("consent")}
          name="consent"
          type="checkbox"
          required
          className="mt-1 size-5 shrink-0 accent-[var(--t-color-accent)]"
          aria-describedby={described("consent")}
        />
        <label htmlFor={id("consent")} className="text-sm text-muted">
          {consent}
        </label>
      </div>
      {err("consent")}
      {err("form")}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-theme bg-accent px-5 font-medium text-paper disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Sending…" : submitLabel}
      </button>
    </form>
  );
}
