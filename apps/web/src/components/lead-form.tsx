"use client";

import { useActionState, useId } from "react";
import { submitLead } from "@/app/actions";
import { cx } from "@/components/ui/primitives";
import type { LeadKind, LeadResult } from "@/lib/leads";

/**
 * The short lead form used across the site: name, email, optional phone and
 * a message, plus the tenant's consent wording. `valuation` adds the address
 * and timeline. Works without JavaScript (a plain form post to the action).
 */
export function LeadForm({
  kind,
  subject,
  consentText,
  defaultMessage = "",
  submitLabel = "Send",
  successTitle = "Thank you. We'll be in touch shortly.",
  successBody,
  onInk = false,
  className,
}: {
  kind: LeadKind;
  subject?: string;
  consentText: string;
  defaultMessage?: string;
  submitLabel?: string;
  successTitle?: string;
  successBody?: string;
  onInk?: boolean;
  className?: string;
}) {
  const [state, action, pending] = useActionState<LeadResult | null, FormData>(submitLead, null);
  const id = useId();
  const errors = state && !state.ok ? state.errors : {};

  if (state?.ok) {
    return (
      <div className={cx("py-6", className)} role="status">
        <p className="font-heading text-2xl leading-tight">{successTitle}</p>
        {successBody ? (
          <p className={cx("mt-3", onInk ? "text-paper/80" : "text-muted")}>{successBody}</p>
        ) : null}
      </div>
    );
  }

  const field = (
    name: "name" | "email" | "phone" | "address",
    label: string,
    type: string,
    autoComplete: string,
    required = true,
  ) => (
    <div className="lead-field">
      <label htmlFor={`${id}-${name}`}>
        {label}
        {required ? null : <span className="lead-optional"> (optional)</span>}
      </label>
      <input
        id={`${id}-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
      />
      {errors[name] ? (
        <p id={`${id}-${name}-error`} className="lead-error">
          {errors[name]}
        </p>
      ) : null}
    </div>
  );

  return (
    <form
      action={action}
      className={cx("lead-form", onInk && "lead-form-on-ink", className)}
      noValidate
    >
      <input type="hidden" name="kind" value={kind} />
      {subject ? <input type="hidden" name="subject" value={subject} /> : null}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-company`}>Leave this empty</label>
        <input id={`${id}-company`} name="company" tabIndex={-1} autoComplete="off" />
      </div>

      {field("name", "Name", "text", "name")}
      {field("email", "Email", "email", "email")}
      {field("phone", "Phone", "tel", "tel", false)}
      {kind === "valuation" ? (
        <>
          {field("address", "Property address", "text", "street-address")}
          <div className="lead-field">
            <label htmlFor={`${id}-timeline`}>When are you thinking of selling?</label>
            <select id={`${id}-timeline`} name="timeline" defaultValue="">
              <option value="">Not sure yet</option>
              <option>Within 3 months</option>
              <option>3 to 6 months</option>
              <option>6 to 12 months</option>
              <option>More than a year</option>
            </select>
          </div>
        </>
      ) : null}
      <div className="lead-field">
        <label htmlFor={`${id}-message`}>
          Message<span className="lead-optional"> (optional)</span>
        </label>
        <textarea id={`${id}-message`} name="message" rows={3} defaultValue={defaultMessage} />
      </div>

      <div className="lead-consent">
        <input
          id={`${id}-consent`}
          type="checkbox"
          name="consent"
          value="yes"
          required
          aria-invalid={errors.consent ? true : undefined}
          aria-describedby={errors.consent ? `${id}-consent-error` : undefined}
        />
        <label htmlFor={`${id}-consent`}>{consentText}</label>
      </div>
      {errors.consent ? (
        <p id={`${id}-consent-error`} className="lead-error">
          {errors.consent}
        </p>
      ) : null}
      {errors.form ? (
        <p className="lead-error" role="alert">
          {errors.form}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={cx(
          "inline-flex min-h-12 w-full items-center justify-center rounded-theme px-6 text-sm font-medium transition-colors duration-300 disabled:opacity-60",
          onInk ? "bg-paper text-ink hover:bg-accent-on-ink" : "bg-ink text-paper hover:bg-accent",
        )}
      >
        {pending ? "Sending…" : submitLabel}
      </button>
      <p className="sr-only" aria-live="polite">
        {pending ? "Sending" : Object.keys(errors).length ? "Please check the form" : ""}
      </p>
    </form>
  );
}
