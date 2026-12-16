import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getCurrentEvent, type CurrentEvent } from "@/lib/data/event";
import { validateSetup } from "@/lib/domain/galger";
import { eventStatusLabels } from "@/lib/domain/labels";
import { AgeGroupForm, EventForm } from "./forms";

export const metadata: Metadata = { title: "Opsætning — Cykelringridning" };

export default function SetupPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Event-opsætning</h1>
      <Suspense fallback={<p className="text-zinc-500">Henter opsætning…</p>}>
        <SetupContent />
      </Suspense>
    </div>
  );
}

async function SetupContent() {
  await requireRole("ADMIN");
  const event = await getCurrentEvent();

  if (!event) {
    return (
      <Section title="Opret event" description="Der er endnu ikke oprettet et event. Start med navn, dato og antal fysiske galger.">
        <EventForm />
      </Section>
    );
  }

  const errors = validateSetup(event.ageGroups, event.physicalGalgeCount);
  const capacity = event.ageGroups.reduce((sum, g) => sum + g.galgeCount * g.participantsPerGalge, 0);
  const registered = event.ageGroups.reduce((sum, g) => sum + g._count.registrations, 0);

  return (
    <>
      <Section title="Event" description={`Status: ${eventStatusLabels[event.status]}`}>
        <EventForm
          event={{
            id: event.id,
            name: event.name,
            date: event.date.toISOString().slice(0, 10),
            status: event.status,
            physicalGalgeCount: event.physicalGalgeCount,
          }}
        />
      </Section>

      <Section
        title="Aldersgrupper"
        description="Alder regnes på konkurrencedagen. Grupper med samme afvikling kører samtidig og deler de fysiske galger. Galgerne nummereres fortløbende efter afvikling og rækkefølge."
      >
        <div className="flex flex-col gap-4">
          {event.ageGroups.map((g) => (
            <details key={g.id} className="rounded-lg border border-zinc-200 bg-white" open={event.ageGroups.length <= 1}>
              <summary className="flex cursor-pointer flex-wrap items-center gap-3 px-4 py-3">
                <ColorDot hex={g.colorHex} />
                <span className="font-medium">{g.name}</span>
                <span className="text-sm text-zinc-500">
                  {g.colorName} · {g.minAge}–{g.maxAge} år · {g.galgeCount} galger × {g.participantsPerGalge} · afvikling {g.heat} ·{" "}
                  {g._count.registrations} tilmeldt
                </span>
              </summary>
              <div className="border-t border-zinc-200 p-4">
                <AgeGroupForm eventId={event.id} group={g} registrations={g._count.registrations} />
              </div>
            </details>
          ))}
          <details className="rounded-lg border border-dashed border-zinc-300 bg-white" open={event.ageGroups.length === 0}>
            <summary className="cursor-pointer px-4 py-3 font-medium">+ Ny aldersgruppe</summary>
            <div className="border-t border-zinc-200 p-4">
              <AgeGroupForm eventId={event.id} nextSortOrder={event.ageGroups.length} />
            </div>
          </details>
        </div>
      </Section>

      <Section
        title="Galger og omskiltning"
        description={`${event.galger.length} logiske galger · plads til ${capacity} deltagere · ${registered} tilmeldt`}
      >
        {errors.length > 0 ? (
          <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            <p className="font-medium">Opsætningen er ikke gyldig — galgeoversigten er ikke opdateret:</p>
            <ul className="mt-1 list-disc pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ) : (
          <GalgeOverview event={event} />
        )}
      </Section>
    </>
  );
}

/** Omskiltningsoversigt: for hver afvikling, hvilken logisk galge der står på hver fysisk galge. */
function GalgeOverview({ event }: { event: CurrentEvent }) {
  const groupById = new Map(event.ageGroups.map((g) => [g.id, g]));
  const heats = [...new Set(event.ageGroups.map((g) => g.heat))].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-6">
      {heats.map((heat) => {
        const galger = event.galger.filter((g) => groupById.get(g.ageGroupId)?.heat === heat);
        const byPhysical = new Map(galger.map((g) => [g.physicalNumber, g]));
        return (
          <div key={heat}>
            <h3 className="mb-2 text-sm font-semibold text-zinc-700">
              Afvikling {heat}:{" "}
              {event.ageGroups
                .filter((g) => g.heat === heat)
                .map((g) => g.name)
                .join(" + ")}
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Array.from({ length: event.physicalGalgeCount }, (_, i) => i + 1).map((physical) => {
                const galge = byPhysical.get(physical);
                const group = galge && groupById.get(galge.ageGroupId);
                if (!galge || !group) {
                  return (
                    <div key={physical} className="rounded-md border border-dashed border-zinc-300 p-2 text-xs text-zinc-400">
                      Fysisk galge {physical}
                      <div className="mt-1">Ikke i brug</div>
                    </div>
                  );
                }
                return (
                  <div
                    key={physical}
                    className="rounded-md border-2 bg-white p-2 text-xs"
                    style={{ borderColor: group.colorHex }}
                  >
                    <div className="text-zinc-500">Fysisk galge {physical}</div>
                    <div className="text-lg font-bold">Galge {galge.number}</div>
                    <div className="flex items-center gap-1">
                      <ColorDot hex={group.colorHex} />
                      {group.colorName}
                    </div>
                    <div className="text-zinc-600">
                      Nr. {galge.firstParticipantNumber}–{galge.firstParticipantNumber + group.participantsPerGalge - 1}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-zinc-600">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function ColorDot({ hex }: { hex: string }) {
  return <span aria-hidden className="inline-block h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: hex }} />;
}
