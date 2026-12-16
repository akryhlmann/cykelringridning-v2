import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getCurrentEvent } from "@/lib/data/event";
import { getRegistrations } from "@/lib/data/registrations";
import { ageOnDate } from "@/lib/domain/galger";
import { eventStatusLabels } from "@/lib/domain/labels";
import { AdminRegistrationForm, EditRegistrationForm, RegistrationToggle } from "./forms";

export const metadata: Metadata = { title: "Tilmeldinger — Cykelringridning" };

export default function RegistrationsPage({ searchParams }: PageProps<"/admin/tilmeldinger">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Tilmeldinger</h1>
      <Suspense fallback={<p className="text-zinc-500">Henter tilmeldinger…</p>}>
        <RegistrationsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const fmtDate = (d: Date) => d.toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

async function RegistrationsContent({ searchParams }: Pick<PageProps<"/admin/tilmeldinger">, "searchParams">) {
  await requireRole("ADMIN");
  const [event, params] = await Promise.all([getCurrentEvent(), searchParams]);
  if (!event) {
    return (
      <p>
        Der er intet event endnu. <Link href="/admin/opsaetning" className="underline">Opret et event</Link> først.
      </p>
    );
  }

  const q = typeof params.q === "string" ? params.q : "";
  const registrations = await getRegistrations(event.id, q);
  const total = event.ageGroups.reduce((s, g) => s + g._count.registrations, 0);
  const capacity = event.ageGroups.reduce((s, g) => s + g.galgeCount * g.participantsPerGalge, 0);
  const groups = [...event.ageGroups].sort((a, b) => a.minAge - b.minAge);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="text-sm text-zinc-600">
          {event.name} · status: <strong>{eventStatusLabels[event.status]}</strong> · {total} af {capacity} pladser
        </p>
        <div className="flex flex-wrap items-start gap-2">
          <a
            href="/admin/tilmeldinger/eksport"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100"
          >
            Eksportér CSV
          </a>
          {(event.status === "CLOSED" || event.status === "REGISTRATION_OPEN") && (
            <RegistrationToggle eventId={event.id} isOpen={event.status === "REGISTRATION_OPEN"} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {groups.map((g) => {
          const cap = g.galgeCount * g.participantsPerGalge;
          const pct = Math.min(100, Math.round((g._count.registrations / cap) * 100));
          return (
            <div key={g.id} className="rounded-lg border border-zinc-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <span aria-hidden className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: g.colorHex }} />
                <span className="font-medium">{g.name}</span>
              </div>
              <p className="mt-1 text-2xl font-semibold">
                {g._count.registrations}
                <span className="text-base font-normal text-zinc-500"> / {cap}</span>
              </p>
              <div className="mt-2 h-2 rounded-full bg-zinc-100" role="img" aria-label={`${pct}% fyldt`}>
                <div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: g.colorHex }} />
              </div>
            </div>
          );
        })}
      </div>

      <details className="rounded-lg border border-dashed border-zinc-300 bg-white">
        <summary className="cursor-pointer px-4 py-3 font-medium">+ Manuel tilmelding</summary>
        <div className="border-t border-zinc-200 p-4">
          <p className="mb-3 text-sm text-zinc-600">Virker også, når tilmeldingen er lukket. Bekræftelsesmail sendes som normalt.</p>
          <AdminRegistrationForm eventId={event.id} />
        </div>
      </details>

      <form className="flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          Søg
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Søg på navn, e-mail eller billetnummer"
          className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <button className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Søg</button>
        {q && (
          <Link href="/admin/tilmeldinger" className="px-2 py-2 text-sm underline">
            Ryd
          </Link>
        )}
      </form>

      {/* Én samlet liste med nøgle per tilmelding: flytter en rettelse barnet til en anden
          aldersgruppe, flyttes rækken i stedet for at blive genskabt, så feedback bevares. */}
      <ul className="flex flex-col gap-2">
        {groups.flatMap((g) => {
          const rows = registrations.filter((r) => r.ageGroupId === g.id);
          if (q && rows.length === 0) return [];
          return [
            <li key={`group-${g.id}`} className="mt-4 flex flex-col gap-1">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <span aria-hidden className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: g.colorHex }} />
                {g.name} <span className="text-sm font-normal text-zinc-500">({rows.length})</span>
              </h2>
              {rows.length === 0 && <p className="text-sm text-zinc-500">Ingen tilmeldte endnu.</p>}
            </li>,
            ...rows.map((r) => (
              <li key={r.id} className="rounded-lg border border-zinc-200 bg-white">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2">
                    <span className="font-medium">{r.name}</span>
                    <span className="text-sm text-zinc-500">
                      {ageOnDate(r.birthDate, event.date)} år · billet {r.ticketNumber} · {r.email}
                    </span>
                    {r.checkIn && (
                      <span className="rounded bg-green-100 px-2 text-xs text-green-800">
                        Mødt · galge {r.checkIn.galge.number} nr. {r.checkIn.participantNumber}
                      </span>
                    )}
                    <span className="ml-auto text-xs text-zinc-400">Tilmeldt {fmtDate(r.createdAt)}</span>
                  </summary>
                  <div className="border-t border-zinc-200 p-4">
                    <EditRegistrationForm
                      registration={{
                        id: r.id,
                        name: r.name,
                        birthDate: r.birthDate.toISOString().slice(0, 10),
                        email: r.email,
                      }}
                    />
                  </div>
                </details>
              </li>
            )),
          ];
        })}
      </ul>
    </>
  );
}
