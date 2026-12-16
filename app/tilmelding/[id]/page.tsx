import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Tilmeldt — Cykelringridning", robots: { index: false } };

export default function ConfirmationPage(props: PageProps<"/tilmelding/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-10">
      <Suspense fallback={<p className="text-zinc-500">Henter tilmelding…</p>}>
        <Confirmation {...props} />
      </Suspense>
    </main>
  );
}

async function Confirmation({ params, searchParams }: PageProps<"/tilmelding/[id]">) {
  await connection();
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const registration = await prisma.registration.findUnique({
    where: { id },
    include: { ageGroup: true, event: true },
  });
  if (!registration) notFound();

  const date = registration.event.date.toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <h1 className="text-3xl font-semibold">{registration.name} er tilmeldt 🎉</h1>
      <div className="rounded-xl border-2 border-zinc-900 bg-white p-6 text-center">
        <p className="text-sm text-zinc-600">Billetnummer</p>
        <p className="text-5xl font-bold tracking-widest">{registration.ticketNumber}</p>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-zinc-600">Arrangement</dt>
        <dd>
          {registration.event.name}, {date}
        </dd>
        <dt className="text-zinc-600">Aldersgruppe</dt>
        <dd>{registration.ageGroup.name}</dd>
        <dt className="text-zinc-600">E-mail</dt>
        <dd>{registration.email}</dd>
      </dl>
      {query.mail === "fejl" ? (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Bekræftelsesmailen kunne ikke sendes. Skriv billetnummeret ned eller tag et skærmbillede — det skal bruges ved
          check-in.
        </p>
      ) : (
        <p className="text-sm text-zinc-600">
          Vi har sendt billetnummeret til {registration.email}. Vis det ved check-in på dagen.
        </p>
      )}
      <Link
        href={`/tilmelding?email=${encodeURIComponent(registration.email)}`}
        className="self-start rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100"
      >
        Tilmeld et barn mere
      </Link>
    </>
  );
}
