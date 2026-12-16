import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Det aktuelle event: det nyeste, der ikke er afsluttet — ellers det senest oprettede.
 * Der er højst ét aktivt event ad gangen.
 */
export async function getCurrentEvent() {
  await connection(); // altid friske data; må ikke prerenderes

  const include = {
    ageGroups: {
      orderBy: [{ heat: "asc" as const }, { sortOrder: "asc" as const }],
      include: { _count: { select: { registrations: true, checkIns: true } } },
    },
    galger: { orderBy: { number: "asc" as const } },
  };

  return (
    (await prisma.event.findFirst({
      where: { status: { not: "ENDED" } },
      orderBy: { date: "desc" },
      include,
    })) ??
    (await prisma.event.findFirst({ orderBy: { createdAt: "desc" }, include }))
  );
}

export type CurrentEvent = NonNullable<Awaited<ReturnType<typeof getCurrentEvent>>>;
