"use server";

import { headers } from "next/headers";
import { currentTenant } from "@/lib/current-tenant";
import { parseLead, storeLead, type LeadResult } from "@/lib/leads";

/** Every lead form posts here. The tenant comes from the request, never the form. */
export async function submitLead(_prev: LeadResult | null, form: FormData): Promise<LeadResult> {
  const { tenant } = await currentTenant();
  if (!tenant) return { ok: false, errors: { form: "This site isn't set up yet." } };
  const parsed = parseLead(form);
  if (!parsed.ok) {
    // Bots get a success they can't tell apart from a real one.
    return parsed.bot ? { ok: true, id: "ok" } : { ok: false, errors: parsed.errors };
  }
  const h = await headers();
  try {
    const stored = await storeLead(parsed.lead, {
      tenant: tenant.config.slug,
      page: h.get("referer") ?? "",
      consentText: tenant.config.compliance.leadConsent,
    });
    return { ok: true, id: stored.id };
  } catch {
    return {
      ok: false,
      errors: {
        form: `We couldn't send this just now. Please call ${tenant.config.contact.phone} and we'll help right away.`,
      },
    };
  }
}
