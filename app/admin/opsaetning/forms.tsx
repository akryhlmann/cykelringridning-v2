"use client";

import { createEvent, deleteAgeGroup, saveAgeGroup, updateEvent } from "./actions";
import { Field, FormFeedback, SubmitButton, useFormAction } from "@/components/form";
import { eventStatusLabels, eventStatusOrder } from "@/lib/domain/labels";
import type { EventStatus } from "@/lib/generated/prisma/enums";

type EventValues = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  status: EventStatus;
  physicalGalgeCount: number;
};

export function EventForm({ event }: { event?: EventValues }) {
  const [state, action, pending] = useFormAction(event ? updateEvent : createEvent);

  return (
    <form action={action} className="flex flex-col gap-4">
      {event && <input type="hidden" name="id" value={event.id} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Field label="Navn" name="name" state={state} defaultValue={event?.name ?? `Cykelringridning ${new Date().getFullYear() + 1}`} className="sm:col-span-2" />
        <Field label="Dato" name="date" type="date" state={state} defaultValue={event?.date} />
        <Field label="Fysiske galger" name="physicalGalgeCount" type="number" min={1} max={50} state={state} defaultValue={event?.physicalGalgeCount ?? 10} />
        {event && (
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label htmlFor="event-status" className="text-xs font-medium text-zinc-600">
              Status
            </label>
            <select
              id="event-status"
              name="status"
              defaultValue={event.status}
              className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
            >
              {eventStatusOrder.map((s) => (
                <option key={s} value={s}>
                  {eventStatusLabels[s]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <FormFeedback state={state} />
      <div>
        <SubmitButton pending={pending}>{event ? "Gem event" : "Opret event"}</SubmitButton>
      </div>
    </form>
  );
}

export type AgeGroupValues = {
  id: string;
  name: string;
  minAge: number;
  maxAge: number;
  colorName: string;
  colorHex: string;
  numberOfRounds: number;
  galgeCount: number;
  participantsPerGalge: number;
  heat: number;
  sortOrder: number;
};

export function AgeGroupForm({
  eventId,
  group,
  nextSortOrder = 0,
  registrations = 0,
}: {
  eventId: string;
  group?: AgeGroupValues;
  nextSortOrder?: number;
  registrations?: number;
}) {
  const [state, action, pending] = useFormAction(saveAgeGroup);
  const [deleteState, deleteAction, deleting] = useFormAction(deleteAgeGroup);

  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="eventId" value={eventId} />
        {group && <input type="hidden" name="id" value={group.id} />}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <Field label="Navn" name="name" state={state} defaultValue={group?.name} className="col-span-2" />
          <Field label="Fra alder" name="minAge" type="number" min={0} state={state} defaultValue={group?.minAge} />
          <Field label="Til alder" name="maxAge" type="number" min={0} state={state} defaultValue={group?.maxAge} />
          <Field label="Farvenavn" name="colorName" state={state} defaultValue={group?.colorName} />
          <Field label="Farve" name="colorHex" type="color" state={state} defaultValue={group?.colorHex ?? "#F28C28"} />
          <Field label="Runder" name="numberOfRounds" type="number" min={1} state={state} defaultValue={group?.numberOfRounds ?? 3} />
          <Field label="Galger" name="galgeCount" type="number" min={1} state={state} defaultValue={group?.galgeCount} />
          <Field label="Deltagere pr. galge" name="participantsPerGalge" type="number" min={1} state={state} defaultValue={group?.participantsPerGalge ?? 15} />
          <Field label="Afvikling" name="heat" type="number" min={1} state={state} defaultValue={group?.heat ?? 1} />
          <Field label="Rækkefølge" name="sortOrder" type="number" min={0} state={state} defaultValue={group?.sortOrder ?? nextSortOrder} />
        </div>
        <FormFeedback state={state} />
        <div className="flex gap-2">
          <SubmitButton pending={pending}>{group ? "Gem" : "Tilføj aldersgruppe"}</SubmitButton>
        </div>
      </form>
      {group && (
        <form
          action={deleteAction}
          onSubmit={(e) => {
            if (!confirm(`Slet aldersgruppen "${group.name}"?`)) e.preventDefault();
          }}
          className="flex flex-col gap-2"
        >
          <input type="hidden" name="id" value={group.id} />
          <FormFeedback state={deleteState} />
          <div>
            <SubmitButton pending={deleting} variant="danger">
              {registrations > 0 ? `Slet (${registrations} tilmeldt — ikke muligt)` : "Slet aldersgruppe"}
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
