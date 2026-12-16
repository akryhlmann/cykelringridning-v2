import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/** Tilmeldinger til et event, evt. filtreret på navn, billetnummer eller e-mail. */
export async function getRegistrations(eventId: string, query?: string) {
  await connection();
  const q = query?.trim();
  return prisma.registration.findMany({
    where: {
      eventId,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { ticketNumber: { startsWith: q } },
            ],
          }
        : {}),
    },
    include: { checkIn: { include: { galge: { select: { number: true } } } } },
    orderBy: [{ name: "asc" }],
  });
}
