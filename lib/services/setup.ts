import type { Prisma } from "@/lib/generated/prisma/client";
import { findAgeGroup, planGalger, validateSetup } from "@/lib/domain/galger";

type Tx = Prisma.TransactionClient;

export type SyncResult = {
  /** Fejl i den samlede opsætning (overlap, kapacitet …). Tom = gyldig. */
  errors: string[];
  /** Tilmeldinger, der ikke passer i nogen aldersgruppe efter ændringen. */
  unassigned: number;
};

/**
 * Bringer afledte data i takt med aldersgrupperne:
 * - Genberegner de logiske galger (kun hvis opsætningen er gyldig og ingen er tjekket ind).
 * - Flytter tilmeldinger til den aldersgruppe, deres alder nu passer i.
 *
 * Skal kaldes i samme transaktion som ændringen, så alt lykkes eller intet gør.
 */
export async function syncEventSetup(tx: Tx, eventId: string): Promise<SyncResult> {
  const event = await tx.event.findUniqueOrThrow({
    where: { id: eventId },
    include: { ageGroups: true },
  });

  const errors = validateSetup(event.ageGroups, event.physicalGalgeCount);
  if (errors.length > 0) return { errors, unassigned: 0 };

  const checkIns = await tx.checkIn.count({ where: { registration: { eventId } } });
  if (checkIns === 0) {
    await tx.galge.deleteMany({ where: { eventId } });
    await tx.galge.createMany({
      data: planGalger(event.ageGroups).map((g) => ({
        eventId,
        ageGroupId: g.ageGroupId,
        number: g.number,
        physicalNumber: g.physicalNumber,
        firstParticipantNumber: g.firstParticipantNumber,
      })),
    });
  }

  // Omfordel tilmeldinger, der endnu ikke er tjekket ind.
  const registrations = await tx.registration.findMany({
    where: { eventId, checkIn: null },
    select: { id: true, birthDate: true, ageGroupId: true },
  });
  let unassigned = 0;
  for (const r of registrations) {
    const group = findAgeGroup(event.ageGroups, r.birthDate, event.date);
    if (!group) {
      unassigned++;
    } else if (group.id !== r.ageGroupId) {
      await tx.registration.update({ where: { id: r.id }, data: { ageGroupId: group.id } });
    }
  }

  return { errors: [], unassigned };
}

/** Ændringer, der påvirker galger, er låst, når første deltager er tjekket ind. */
export async function isGalgeLayoutLocked(tx: Tx, eventId: string): Promise<boolean> {
  return (await tx.checkIn.count({ where: { registration: { eventId } } })) > 0;
}

export async function writeAuditLog(
  tx: Tx,
  entry: {
    eventId: string;
    userId: string | null;
    action: string;
    entity: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
  },
) {
  await tx.auditLog.create({
    data: {
      ...entry,
      before: entry.before === undefined ? undefined : (JSON.parse(JSON.stringify(entry.before)) as Prisma.InputJsonValue),
      after: entry.after === undefined ? undefined : (JSON.parse(JSON.stringify(entry.after)) as Prisma.InputJsonValue),
    },
  });
}
