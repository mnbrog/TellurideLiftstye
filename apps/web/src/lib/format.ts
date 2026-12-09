/** tel: link from a display phone number; keeps digits and a leading +. */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") ? digits : `+1${digits}`}`;
}

/** Two-letter monogram from a name, skipping quoted nicknames: `Andrew "Drufur" Williamson` → "AW". */
export function initials(name: string): string {
  const words = name
    .replace(/["“”][^"“”]*["“”]/g, " ")
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w));
  if (words.length === 0) return "";
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : "";
  return (first + last).toUpperCase();
}

/** What people call someone: the quoted nickname if there is one, else the first name. */
export function callName(name: string): string {
  const nick = /["“]([^"“”]+)["”]/.exec(name)?.[1]?.trim();
  return nick || name.trim().split(/\s+/)[0] || name;
}

/** URL slug from a name: `Andrew “Drufur” Williamson` → "andrew-drufur-williamson". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** 3250000 → "$3.25M"; 12900000 → "$12.9M"; 850000 → "$850K". For pins and compact labels. */
export function compactPrice(n: number): string {
  if (n >= 1e6) {
    const m = n / 1e6;
    const digits = m >= 10 ? 1 : 2;
    return `$${Number(m.toFixed(digits))}M`;
  }
  return `$${Math.round(n / 1e3)}K`;
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** 3250000 → "$3,250,000". */
export function fullPrice(n: number): string {
  return usd.format(n);
}

const num = new Intl.NumberFormat("en-US");

/** 12500 → "12,500". */
export function formatNumber(n: number): string {
  return num.format(n);
}
