"use client";

import { Field, FormFeedback, SubmitButton, useFormAction } from "@/components/form";
import { adminRegister, deleteRegistration, setRegistrationOpen, updateRegistration } from "./actions";

export function AdminRegistrationForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useFormAction(adminRegister);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="eventId" value={eventId} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Barnets navn" name="name" state={state} />
        <Field label="Fødselsdato" name="birthDate" type="date" state={state} />
        <Field label="E-mail" name="email" type="email" state={state} />
      </div>
      <FormFeedback state={state} />
      <div>
        <SubmitButton pending={pending}>Tilmeld</SubmitButton>
      </div>
    </form>
  );
}

export function EditRegistrationForm({
  registration,
}: {
  registration: { id: string; name: string; birthDate: string; email: string };
}) {
  const [state, action, pending] = useFormAction(updateRegistration);
  const [deleteState, deleteAction, deleting] = useFormAction(deleteRegistration);
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={registration.id} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Navn" name="name" state={state} defaultValue={registration.name} />
          <Field label="Fødselsdato" name="birthDate" type="date" state={state} defaultValue={registration.birthDate} />
          <Field label="E-mail" name="email" type="email" state={state} defaultValue={registration.email} />
        </div>
        <FormFeedback state={state} />
        <div>
          <SubmitButton pending={pending}>Gem</SubmitButton>
        </div>
      </form>
      <form
        action={deleteAction}
        onSubmit={(e) => {
          if (!confirm(`Slet tilmeldingen for ${registration.name}?`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={registration.id} />
        <FormFeedback state={deleteState} />
        <SubmitButton pending={deleting} variant="danger">
          Slet tilmelding
        </SubmitButton>
      </form>
    </div>
  );
}

export function RegistrationToggle({ eventId, isOpen }: { eventId: string; isOpen: boolean }) {
  const [state, action, pending] = useFormAction(setRegistrationOpen);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="open" value={String(!isOpen)} />
      <div>
        <SubmitButton pending={pending} variant={isOpen ? "danger" : "primary"}>
          {isOpen ? "Luk tilmelding" : "Åbn tilmelding"}
        </SubmitButton>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
