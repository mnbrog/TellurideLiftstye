"use server";

import { createHash } from "node:crypto";
import { currentTenant } from "@/lib/current-tenant";
import { parseLead, type LeadState } from "@/lib/leads";

/**
 * Receives a lead form. Until M3 adds the database, email and CRM routing,
 * leads are validated and logged without personal details, and nothing is sent.
 */
export async function submitLead(_prev: LeadState, form: FormData): Promise<LeadState> {
  // Honeypot: people never fill this field in.
  if (String(form.get("website") ?? "") !== "") return { status: "sent", name: "" };

  const { tenant } = await currentTenant();
  if (!tenant) return { status: "error", errors: { form: "This site isn't set up yet." } };

  const result = parseLead(form);
  if (!result.ok) return { status: "error", errors: result.errors };

  const consentHash = createHash("sha256")
    .update(tenant.config.compliance.leadConsent)
    .digest("hex")
    .slice(0, 12);
  console.info(
    `[lead] tenant=${tenant.config.slug} kind=${result.lead.kind} listing=${result.lead.listing || "-"} consent=${consentHash} (not delivered: M3)`,
  );
  return { status: "sent", name: result.lead.name };
}
