import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentEvent } from "@/lib/data/event";
import { RegistrationForm } from "./registration-form";

export const metadata: Metadata = { title: "Tilmelding — Cykelringridning" };

export default function RegistrationPage({ searchParams }: PageProps<"/tilmelding">) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold">Tilmelding til cykelringridning</h1>
      <Suspense fallback={<p className="text-zinc-500">Henter tilmelding…</p>}>
        <RegistrationContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RegistrationContent({ searchParams }: Pick<PageProps<"/tilmelding">, "searchParams">) {
  const [event, params] = await Promise.all([getCurrentEvent(), searchParams]);
  const email = typeof params.email === "string" ? params.email : undefined;

  if (!event || event.status !== "REGISTRATION_OPEN") {
    return (
      <p className="rounded-md bg-zinc-100 px-4 py-3">
        Tilmeldingen er ikke åben i øjeblikket.
        {event && event.status === "CLOSED" && " Kig forbi igen senere."}
      </p>
    );
  }

  const date = event.date.toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const groups = [...event.ageGroups].sort((a, b) => a.minAge - b.minAge);

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-lg">
          <strong>{event.name}</strong> — {date}
        </p>
        <p className="text-sm text-zinc-600">
          Aldersgruppe findes ud fra barnets alder på dagen:{" "}
          {groups.map((g) => `${g.minAge}–${g.maxAge} år`).join(", ")}. Tilmeld ét barn ad gangen.
        </p>
      </div>
      <RegistrationForm defaultEmail={email} />
    </>
  );
}
