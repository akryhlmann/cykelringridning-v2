"use client";

import { Field, FormFeedback, SubmitButton, useFormAction } from "@/components/form";
import { register } from "./actions";

export function RegistrationForm({ defaultEmail }: { defaultEmail?: string }) {
  const [state, action, pending] = useFormAction(register);
  const consentError = state.fieldErrors?.consent;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Field label="Barnets fulde navn" name="name" state={state} autoComplete="off" required />
      <Field
        label="Barnets fødselsdato"
        name="birthDate"
        type="date"
        state={state}
        required
        hint="Bruges til at finde barnets aldersgruppe."
      />
      <Field
        label="Forælders e-mail"
        name="email"
        type="email"
        state={state}
        defaultValue={defaultEmail}
        autoComplete="email"
        required
        hint="Billetnummeret sendes hertil."
      />

      {/* Honeypot — skjult for mennesker */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="consent" className="mt-1" aria-invalid={consentError ? true : undefined} />
          <span>
            Jeg accepterer, at navn, fødselsdato og e-mail gemmes til brug for arrangementet. Oplysningerne slettes efter
            arrangementet.
          </span>
        </label>
        {consentError && <p className="text-xs text-red-700">{consentError}</p>}
      </div>

      <FormFeedback state={state} />
      <div>
        <SubmitButton pending={pending}>Tilmeld</SubmitButton>
      </div>
    </form>
  );
}
