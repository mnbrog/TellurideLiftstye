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
