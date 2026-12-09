"use client";

import { useId, useState } from "react";
import { cx } from "@/components/ui/primitives";
import { estimateMortgage } from "@/lib/mortgage";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/**
 * A monthly-cost estimate: principal and interest, tax, insurance and HOA.
 * All inputs are editable; the defaults come from tenant config and the
 * listing. Clearly labelled as an estimate, not a quote.
 */
export function MortgageCalculator({
  price: initialPrice,
  taxAnnual,
  hoaMonthly,
  defaults,
  editablePrice = false,
  className,
}: {
  price: number;
  taxAnnual?: number | null;
  hoaMonthly?: number | null;
  defaults: { ratePct: number; downPaymentPct: number; termYears: number; insurancePct: number };
  editablePrice?: boolean;
  className?: string;
}) {
  const id = useId();
  const [price, setPrice] = useState(initialPrice);
  const [down, setDown] = useState(defaults.downPaymentPct);
  const [rate, setRate] = useState(defaults.ratePct);
  const [term, setTerm] = useState(defaults.termYears);
  const e = estimateMortgage({
    price,
    downPaymentPct: down,
    ratePct: rate,
    termYears: term,
    taxAnnual: editablePrice ? null : taxAnnual,
    hoaMonthly,
    insurancePct: defaults.insurancePct,
  });
  const parts = [
    { label: "Principal and interest", value: e.principalAndInterest, tone: "bg-ink" },
    { label: "Property tax", value: e.tax, tone: "bg-accent" },
    { label: "Insurance", value: e.insurance, tone: "bg-stone" },
    ...(e.hoa ? [{ label: "HOA dues", value: e.hoa, tone: "bg-line" }] : []),
  ];

  return (
    <div className={cx("grid gap-8 md:grid-cols-2 md:gap-12", className)}>
      <div className="grid content-start gap-5">
        {editablePrice ? (
          <div className="lead-field">
            <label htmlFor={`${id}-price`} className="flex justify-between">
              <span>Home price</span>
              <span className="font-normal text-muted tabular-nums">{usd.format(price)}</span>
            </label>
            <input
              id={`${id}-price`}
              type="number"
              inputMode="numeric"
              min={0}
              step={25000}
              value={price}
              onChange={(ev) => setPrice(Math.max(0, Number(ev.target.value) || 0))}
            />
          </div>
        ) : null}
        <div className="lead-field">
          <label htmlFor={`${id}-down`} className="flex justify-between">
            <span>Down payment</span>
            <span className="font-normal text-muted tabular-nums">
              {down}% · {usd.format(e.downPayment)}
            </span>
          </label>
          <input
            id={`${id}-down`}
            type="range"
            min={0}
            max={60}
            step={5}
            value={down}
            onChange={(ev) => setDown(Number(ev.target.value))}
            className="range"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="lead-field">
            <label htmlFor={`${id}-rate`}>Interest rate (%)</label>
            <input
              id={`${id}-rate`}
              type="number"
              inputMode="decimal"
              min={0}
              max={20}
              step={0.125}
              value={rate}
              onChange={(ev) => setRate(Math.min(20, Math.max(0, Number(ev.target.value) || 0)))}
            />
          </div>
          <div className="lead-field">
            <label htmlFor={`${id}-term`}>Loan term</label>
            <select
              id={`${id}-term`}
              value={term}
              onChange={(ev) => setTerm(Number(ev.target.value))}
            >
              {[30, 20, 15, 10].map((y) => (
                <option key={y} value={y}>
                  {y} years
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div>
        <p className="eyebrow text-muted">Estimated monthly cost</p>
        <p className="mt-2 font-heading text-5xl leading-none tabular-nums" aria-live="polite">
          {usd.format(e.total)}
        </p>
        <div className="mt-6 flex h-2 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
          {parts.map((p) => (
            <span
              key={p.label}
              className={cx("h-full transition-[width] duration-500 ease-out-soft", p.tone)}
              style={{ width: `${e.total ? (p.value / e.total) * 100 : 0}%` }}
            />
          ))}
        </div>
        <dl className="mt-5 grid gap-2.5 text-sm">
          {parts.map((p) => (
            <div key={p.label} className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2.5 text-muted">
                <span aria-hidden="true" className={cx("size-2.5 rounded-full", p.tone)} />
                {p.label}
              </dt>
              <dd className="tabular-nums">{usd.format(p.value)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs leading-relaxed text-muted">
          An estimate for planning, not a loan offer. The rate is an example; a lender will quote
          yours. Tax is{" "}
          {taxAnnual && !editablePrice ? "from the listing" : "estimated from the price"}, and
          insurance is about {defaults.insurancePct}% of the price a year.
        </p>
      </div>
    </div>
  );
}
