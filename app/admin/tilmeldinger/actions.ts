"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState } from "@/lib/form-state";
import { prisma } from "@/lib/prisma";
import { findAgeGroup, validateSetup } from "@/lib/domain/galger";
import { createRegistration, registrationSchema } from "@/lib/services/registration";
import { writeAuditLog } from "@/lib/services/setup";

const PATH = "/admin/tilmeldinger";

export async function adminRegister(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const eventId = z.string().min(1).parse(formData.get("eventId"));
  const parsed = registrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const result = await createRegistration(eventId, parsed.data, { userId });
  if (!result.ok) {
    return result.field ? { fieldErrors: { [result.field]: result.message } } : { message: result.message };
  }
  revalidatePath(PATH);
  return {
    ok: true,
    message: `${parsed.data.name} er tilmeldt.${result.emailSent ? " Bekræftelse sendt." : " Bekræftelsesmailen kunne ikke sendes."}`,
  };
}

export async function updateRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const id = z.string().min(1).parse(formData.get("id"));
  const parsed = registrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  return prisma.$transaction(async (tx) => {
    const before = await tx.registration.findUniqueOrThrow({
      where: { id },
      include: { event: { include: { ageGroups: true } }, checkIn: true },
    });
    const group = findAgeGroup(before.event.ageGroups, parsed.data.birthDate, before.event.date);
    if (!group) return { fieldErrors: { birthDate: "Alderen passer ikke i nogen aldersgruppe" } };
    if (before.checkIn && group.id !== before.ageGroupId) {
      return { message: "Deltageren er tjekket ind — aldersgruppen kan ikke ændres. Annullér check-in først." };
    }

    const after = await tx.registration.update({ where: { id }, data: { ...parsed.data, ageGroupId: group.id } });
    const { event: _e, checkIn: _c, ...beforeRow } = before;
    void _e;
    void _c;
    await writeAuditLog(tx, { eventId: before.eventId, userId, action: "registration.update", entity: "Registration", entityId: id, before: beforeRow, after });

    revalidatePath(PATH);
    return { ok: true, message: group.id !== before.ageGroupId ? `Gemt — flyttet til ${group.name}.` : "Gemt." };
  });
}

export async function deleteRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const id = z.string().min(1).parse(formData.get("id"));

  await prisma.$transaction(async (tx) => {
    const before = await tx.registration.findUniqueOrThrow({ where: { id } });
    await tx.registration.delete({ where: { id } });
    await writeAuditLog(tx, { eventId: before.eventId, userId, action: "registration.delete", entity: "Registration", entityId: id, before });
  });

  revalidatePath(PATH);
  return { ok: true, message: "Tilmelding slettet." };
}

export async function setRegistrationOpen(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const eventId = z.string().min(1).parse(formData.get("eventId"));
  const open = formData.get("open") === "true";

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUniqueOrThrow({ where: { id: eventId }, include: { ageGroups: true } });
    if (event.status !== "CLOSED" && event.status !== "REGISTRATION_OPEN") {
      return { message: "Tilmeldingen kan kun åbnes og lukkes, før check-in starter." };
    }
    if (open) {
      const errors = validateSetup(event.ageGroups, event.physicalGalgeCount);
      if (event.ageGroups.length === 0) errors.push("Opret mindst én aldersgruppe.");
      if (errors.length) return { message: "Opsætningen skal være gyldig, før tilmeldingen åbnes.", errors };
    }
    const status = open ? "REGISTRATION_OPEN" : "CLOSED";
    await tx.event.update({ where: { id: eventId }, data: { status } });
    await writeAuditLog(tx, { eventId, userId, action: "event.status", entity: "Event", entityId: eventId, before: { status: event.status }, after: { status } });

    revalidatePath(PATH);
    return { ok: true, message: open ? "Tilmeldingen er åben." : "Tilmeldingen er lukket." };
  });
}
