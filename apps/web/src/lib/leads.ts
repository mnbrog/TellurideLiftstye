import { z } from "zod";

export const leadKinds = ["contact", "showing"] as const;

export const interests = [
  "Buying",
  "Selling",
  "Buying and selling",
  "Renting",
  "Investing",
  "Area information",
  "Other",
] as const;

export const leadSchema = z.object({
  kind: z.enum(leadKinds),
  name: z.string().trim().min(1, "Please add your name.").max(120),
  email: z.email("Please check your email address.").max(200),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9()+\-.\s]*$/, "Please use digits for the phone number.")
    .optional()
    .or(z.literal("")),
  interest: z.enum(interests).optional().or(z.literal("")),
  message: z.string().trim().max(4000).optional().or(z.literal("")),
  listing: z.string().trim().max(40).optional().or(z.literal("")),
  consent: z.literal("on", { error: "Please agree to be contacted so we can reply." }),
});

export type Lead = z.output<typeof leadSchema>;

export type LeadState =
  | { status: "idle" }
  | { status: "error"; errors: Record<string, string> }
  | { status: "sent"; name: string };

export function parseLead(
  form: FormData,
): { ok: true; lead: Lead } | { ok: false; errors: Record<string, string> } {
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = leadSchema.safeParse(raw);
  if (parsed.success) return { ok: true, lead: parsed.data };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return { ok: false, errors };
}
