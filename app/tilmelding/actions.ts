"use server";

import { redirect } from "next/navigation";
import { fieldErrors, type FormState } from "@/lib/form-state";
import { getCurrentEvent } from "@/lib/data/event";
import { createRegistration, registrationSchema } from "@/lib/services/registration";

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  // Honeypot: et skjult felt, som kun robotter udfylder.
  if (formData.get("website")) return { message: "Tilmeldingen kunne ikke gennemføres." };

  if (formData.get("consent") !== "on") {
    return { fieldErrors: { consent: "Du skal acceptere betingelserne for at tilmelde" } };
  }

  const parsed = registrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const event = await getCurrentEvent();
  if (!event) return { message: "Der er ingen aktiv tilmelding." };

  const result = await createRegistration(event.id, parsed.data);
  if (!result.ok) {
    return result.field ? { fieldErrors: { [result.field]: result.message } } : { message: result.message };
  }

  redirect(`/tilmelding/${result.registrationId}${result.emailSent ? "" : "?mail=fejl"}`);
}
