import { requireRole } from "@/lib/auth";
import { getCurrentEvent } from "@/lib/data/event";
import { getRegistrations } from "@/lib/data/registrations";
import { ageOnDate } from "@/lib/domain/galger";

/** CSV-eksport af deltagerlisten. Semikolon og BOM, så dansk Excel åbner den korrekt. */
export async function GET() {
  await requireRole("ADMIN");
  const event = await getCurrentEvent();
  if (!event) return new Response("Intet event", { status: 404 });

  const groups = new Map(event.ageGroups.map((g) => [g.id, g]));
  const rows = await getRegistrations(event.id);
  const cell = (v: string | number) => {
    const s = String(v);
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const header = ["Billetnummer", "Navn", "Fødselsdato", "Alder", "Aldersgruppe", "E-mail", "Tilmeldt", "Mødt", "Galge", "Deltagernummer"];
  const lines = rows.map((r) =>
    [
      r.ticketNumber,
      r.name,
      r.birthDate.toISOString().slice(0, 10),
      ageOnDate(r.birthDate, event.date),
      groups.get(r.ageGroupId)?.name ?? "",
      r.email,
      r.createdAt.toISOString().slice(0, 10),
      r.checkIn ? "Ja" : "Nej",
      r.checkIn?.galge.number ?? "",
      r.checkIn?.participantNumber ?? "",
    ]
      .map(cell)
      .join(";"),
  );

  const csv = "\uFEFF" + [header.join(";"), ...lines].join("\r\n");
  const filename = `tilmeldinger-${event.date.toISOString().slice(0, 4)}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
