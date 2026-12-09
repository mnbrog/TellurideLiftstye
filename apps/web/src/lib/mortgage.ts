/** Monthly principal and interest for a fixed-rate loan. */
export function monthlyPayment(principal: number, ratePct: number, years: number): number {
  if (principal <= 0) return 0;
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - (1 + r) ** -n);
}

export interface MortgageInput {
  price: number;
  downPaymentPct: number;
  ratePct: number;
  termYears: number;
  /** Property tax per year; estimated from the price when unknown. */
  taxAnnual?: number | null;
  hoaMonthly?: number | null;
  insurancePct: number;
}

export interface MortgageEstimate {
  loan: number;
  downPayment: number;
  principalAndInterest: number;
  tax: number;
  insurance: number;
  hoa: number;
  total: number;
}

/** A typical effective property-tax rate, used only when a listing has no tax figure. */
const FALLBACK_TAX_RATE = 0.005;

export function estimateMortgage(i: MortgageInput): MortgageEstimate {
  const price = Math.max(0, i.price);
  const downPayment = (price * Math.min(Math.max(i.downPaymentPct, 0), 100)) / 100;
  const loan = price - downPayment;
  const principalAndInterest = monthlyPayment(loan, i.ratePct, i.termYears);
  const tax = (i.taxAnnual ?? price * FALLBACK_TAX_RATE) / 12;
  const insurance = (price * i.insurancePct) / 100 / 12;
  const hoa = i.hoaMonthly ?? 0;
  return {
    loan,
    downPayment,
    principalAndInterest,
    tax,
    insurance,
    hoa,
    total: principalAndInterest + tax + insurance + hoa,
  };
}
