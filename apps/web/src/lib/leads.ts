import { createHash, randomUUID } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

/*
 * Lead forms (inquiries, valuation requests, contact). Until an email or CRM
 * provider is chosen, leads are appended to a local JSON Lines file
 * (LEADS_DIR, default .data/). Nothing is sent anywhere.
 */

export const leadKinds = ["listing", "valuation", "contact", "buying", "agent"] as const;
export type LeadKind = (typeof leadKinds)[number];

const trimmed = (max: number) => z.string().trim().max(max);

export const leadSchema = z.object({
  kind: z.enum(leadKinds),
  name: trimmed(120).min(1, "Please add your name."),
  email: z.email("Please check your email address.").max(200),
  phone: trimmed(40)
    .regex(/^[0-9()+\-.\s]*$/, "Please use digits for the phone number.")
    .optional()
    .or(z.literal("")),
  message: trimmed(4000).optional(),
  /** The listing, agent or address the lead is about. */
  subject: trimmed(300).optional(),
  /** Extra fields for valuation requests. */
  address: trimmed(300).optional(),
  timeline: trimmed(60).optional(),
  consent: z.literal("yes", { error: "Please agree to be contacted so we can reply." }),
  /** A hidden field people never fill in; bots often do. */
  company: z.string().max(0).optional().or(z.literal("")),
});

export type LeadInput = z.input<typeof leadSchema>;

export interface StoredLead {
  id: string;
  tenant: string;
  receivedAt: string;
  page: string;
  kind: LeadKind;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  subject?: string;
  address?: string;
  timeline?: string;
  /** The consent wording the person agreed to, by hash, so it can be proven later. */
  consentHash: string;
}

export function consentHash(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export type LeadResult =
  | { ok: true; id: string }
  | { ok: false; errors: Partial<Record<keyof LeadInput | "form", string>> };

/** Validates a form submission. Bots that fill the hidden field get a quiet success. */
export function parseLead(
  form: FormData,
):
  | { ok: true; lead: z.output<typeof leadSchema> }
  | { ok: false; bot: boolean; errors: Partial<Record<keyof LeadInput | "form", string>> } {
  const raw = Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, v as string]),
  );
  if (raw.company) return { ok: false, bot: true, errors: {} };
  const parsed = leadSchema.safeParse(raw);
  if (parsed.success) return { ok: true, lead: parsed.data };
  const errors: Partial<Record<keyof LeadInput | "form", string>> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form") as keyof LeadInput;
    errors[key] ??= issue.message;
  }
  return { ok: false, bot: false, errors };
}

export function leadsDir(): string {
  return process.env.LEADS_DIR || path.join(process.cwd(), ".data");
}

export async function storeLead(
  lead: z.output<typeof leadSchema>,
  meta: { tenant: string; page: string; consentText: string },
): Promise<StoredLead> {
  const stored: StoredLead = {
    id: randomUUID(),
    tenant: meta.tenant,
    receivedAt: new Date().toISOString(),
    page: meta.page.slice(0, 300),
    kind: lead.kind,
    name: lead.name,
    email: lead.email,
    ...(lead.phone ? { phone: lead.phone } : {}),
    ...(lead.message ? { message: lead.message } : {}),
    ...(lead.subject ? { subject: lead.subject } : {}),
    ...(lead.address ? { address: lead.address } : {}),
    ...(lead.timeline ? { timeline: lead.timeline } : {}),
    consentHash: consentHash(meta.consentText),
  };
  const dir = leadsDir();
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, "leads.jsonl"), `${JSON.stringify(stored)}\n`, "utf8");
  return stored;
}
