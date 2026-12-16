import { prisma } from "@/lib/prisma";
import { findAgeGroup } from "@/lib/domain/galger";
import { generateTicketNumber } from "@/lib/domain/ticket";
import { registrationConfirmationEmail, sendEmail } from "@/lib/email";
import { writeAuditLog } from "@/lib/services/setup";
import type { RegistrationInput } from "@/lib/domain/registration";

export { registrationSchema, type RegistrationInput } from "@/lib/domain/registration";


type Failure = { ok: false; message: string; field?: keyof RegistrationInput };

export type RegistrationResult = { ok: true; registrationId: string; emailSent: boolean } | Failure;

type Created = { ok: true; id: string; email: Parameters<typeof registrationConfirmationEmail>[0] };

/**
 * Opretter en tilmelding: finder aldersgruppe ud fra alder på konkurrencedagen,
 * tjekker kapacitet og dubletter, tildeler et unikt billetnummer og sender bekræftelse.
 *
 * `admin` tillader tilmelding uden for "Tilmelding åben" og skriver i audit-loggen.
 */
export async function createRegistration(
  eventId: string,
  input: RegistrationInput,
  admin?: { userId: string | null },
): Promise<RegistrationResult> {
  const result = await prisma.$transaction(async (tx): Promise<Failure | Created> => {
    const event = await tx.event.findUniqueOrThrow({
      where: { id: eventId },
      include: { ageGroups: { include: { _count: { select: { registrations: true } } } } },
    });

    if (!admin && event.status !== "REGISTRATION_OPEN") {
      return { ok: false, message: "Tilmeldingen er lukket." };
    }

    const group = findAgeGroup(event.ageGroups, input.birthDate, event.date);
    if (!group) {
      const min = Math.min(...event.ageGroups.map((g) => g.minAge));
      const max = Math.max(...event.ageGroups.map((g) => g.maxAge));
      return {
        ok: false,
        field: "birthDate",
        message: `Barnet skal være mellem ${min} og ${max} år på konkurrencedagen.`,
      };
    }

    const capacity = group.galgeCount * group.participantsPerGalge;
    if (group._count.registrations >= capacity) {
      return { ok: false, message: `Aldersgruppen ${group.name} er fuld (${capacity} pladser).` };
    }

    const duplicate = await tx.registration.findFirst({
      where: { eventId, birthDate: input.birthDate, name: { equals: input.name, mode: "insensitive" } },
      select: { id: true },
    });
    if (duplicate) {
      return { ok: false, message: `${input.name} med denne fødselsdato er allerede tilmeldt.` };
    }

    const existing = await tx.registration.findMany({ where: { eventId }, select: { ticketNumber: true } });
    const ticketNumber = generateTicketNumber(new Set(existing.map((r) => r.ticketNumber)));

    const registration = await tx.registration.create({
      data: { eventId, ageGroupId: group.id, ticketNumber, ...input },
    });

    if (admin) {
      await writeAuditLog(tx, {
        eventId,
        userId: admin.userId,
        action: "registration.create",
        entity: "Registration",
        entityId: registration.id,
        after: registration,
      });
    }

    return {
      ok: true,
      id: registration.id,
      email: {
        to: registration.email,
        childName: registration.name,
        ticketNumber,
        ageGroupName: group.name,
        eventName: event.name,
        eventDate: event.date,
      },
    };
  });

  if (!result.ok) return result;

  // Mailen sendes efter transaktionen: en fejl i mailen må ikke annullere tilmeldingen.
  const sent = await sendEmail(registrationConfirmationEmail(result.email));
  if (!sent.ok) console.error(`Bekræftelsesmail til tilmelding ${result.id} fejlede: ${sent.error}`);
  return { ok: true, registrationId: result.id, emailSent: sent.ok };
}
