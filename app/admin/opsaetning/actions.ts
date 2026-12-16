"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EventStatus } from "@/lib/generated/prisma/enums";
import { validateSetup } from "@/lib/domain/galger";
import { eventStatusLabels } from "@/lib/domain/labels";
import { isGalgeLayoutLocked, syncEventSetup, writeAuditLog } from "@/lib/services/setup";

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: string[];
  fieldErrors?: Record<string, string>;
};

const PATH = "/admin/opsaetning";

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0]);
    out[key] ??= issue.message;
  }
  return out;
}

const int = (label: string, min: number, max: number) =>
  z.coerce
    .number({ message: `${label} skal være et tal` })
    .int(`${label} skal være et helt tal`)
    .min(min, `${label} skal være mindst ${min}`)
    .max(max, `${label} må højst være ${max}`);

// ─── Event ────────────────────────────────────────────────────────────────────

const eventSchema = z.object({
  name: z.string().trim().min(1, "Navn skal udfyldes").max(100),
  date: z.iso.date("Vælg en gyldig dato").transform((d) => new Date(d)),
  physicalGalgeCount: int("Antal fysiske galger", 1, 50),
});

export async function createEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const active = await prisma.event.count({ where: { status: { not: "ENDED" } } });
  if (active > 0) return { message: "Der findes allerede et aktivt event. Afslut det først." };

  await prisma.$transaction(async (tx) => {
    const event = await tx.event.create({ data: parsed.data });
    await writeAuditLog(tx, { eventId: event.id, userId, action: "event.create", entity: "Event", entityId: event.id, after: event });
  });

  revalidatePath(PATH);
  return { ok: true, message: "Event oprettet." };
}

const updateEventSchema = eventSchema.extend({
  id: z.string().min(1),
  status: z.enum(EventStatus),
});

export async function updateEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const parsed = updateEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { id, ...data } = parsed.data;

  return prisma.$transaction(async (tx) => {
    const before = await tx.event.findUniqueOrThrow({ where: { id }, include: { ageGroups: true } });

    if (data.physicalGalgeCount !== before.physicalGalgeCount && (await isGalgeLayoutLocked(tx, id))) {
      return { fieldErrors: { physicalGalgeCount: "Kan ikke ændres, når deltagere er tjekket ind." } };
    }

    // Opsætningen skal være gyldig, før eventet forlader "Lukket".
    if (data.status !== "CLOSED") {
      const errors = validateSetup(before.ageGroups, data.physicalGalgeCount);
      if (before.ageGroups.length === 0) errors.push("Opret mindst én aldersgruppe.");
      if (errors.length > 0) {
        return {
          message: `Status kan ikke sættes til "${eventStatusLabels[data.status]}", før opsætningen er gyldig.`,
          errors,
        };
      }
    }

    const after = await tx.event.update({ where: { id }, data });
    const sync = await syncEventSetup(tx, id);
    const { ageGroups: _omit, ...beforeEvent } = before;
    void _omit;
    await writeAuditLog(tx, { eventId: id, userId, action: "event.update", entity: "Event", entityId: id, before: beforeEvent, after });

    revalidatePath(PATH);
    return { ok: true, message: "Event gemt.", errors: sync.errors };
  });
}

// ─── Aldersgrupper ────────────────────────────────────────────────────────────

const ageGroupSchema = z
  .object({
    id: z.string().optional(),
    eventId: z.string().min(1),
    name: z.string().trim().min(1, "Navn skal udfyldes").max(50),
    minAge: int("Fra-alder", 0, 99),
    maxAge: int("Til-alder", 0, 99),
    colorName: z.string().trim().min(1, "Farve skal udfyldes").max(30),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Vælg en farve"),
    numberOfRounds: int("Antal runder", 1, 20),
    galgeCount: int("Antal galger", 1, 50),
    participantsPerGalge: int("Deltagere per galge", 1, 50),
    heat: int("Afvikling", 1, 10),
    sortOrder: int("Rækkefølge", 0, 100),
  })
  .refine((v) => v.minAge <= v.maxAge, { path: ["maxAge"], message: "Til-alder skal være mindst fra-alder" });

/** Felter, der ændrer galgernes nummerering eller armbåndsnumre. */
const layoutFields = ["galgeCount", "participantsPerGalge", "heat", "sortOrder"] as const;

export async function saveAgeGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const raw = Object.fromEntries(formData);
  const parsed = ageGroupSchema.safeParse({ ...raw, id: raw.id || undefined });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { id, eventId, ...data } = parsed.data;

  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await isGalgeLayoutLocked(tx, eventId);
      const before = id ? await tx.ageGroup.findUniqueOrThrow({ where: { id } }) : null;

      if (locked && (!before || layoutFields.some((f) => before[f] !== data[f]))) {
        return {
          message:
            "Galger, kapacitet, afvikling og rækkefølge kan ikke ændres, når deltagere er tjekket ind — armbåndene er allerede udleveret.",
        };
      }

      const after = before
        ? await tx.ageGroup.update({ where: { id: before.id }, data })
        : await tx.ageGroup.create({ data: { ...data, eventId } });

      const sync = await syncEventSetup(tx, eventId);
      await writeAuditLog(tx, {
        eventId,
        userId,
        action: before ? "ageGroup.update" : "ageGroup.create",
        entity: "AgeGroup",
        entityId: after.id,
        before: before ?? undefined,
        after,
      });

      revalidatePath(PATH);
      const notes = sync.unassigned > 0 ? [`${sync.unassigned} tilmelding(er) passer ikke i nogen aldersgruppe.`] : [];
      return { ok: true, message: before ? "Aldersgruppe gemt." : "Aldersgruppe oprettet.", errors: [...sync.errors, ...notes] };
    });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "P2002") {
      return { fieldErrors: { name: "Der findes allerede en aldersgruppe med det navn" } };
    }
    throw e;
  }
}

export async function deleteAgeGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireRole("ADMIN");
  const id = z.string().min(1).parse(formData.get("id"));

  return prisma.$transaction(async (tx) => {
    const group = await tx.ageGroup.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    });
    if (group._count.registrations > 0) {
      return { message: `Kan ikke slettes: ${group._count.registrations} tilmelding(er) hører til gruppen.` };
    }
    if (await isGalgeLayoutLocked(tx, group.eventId)) {
      return { message: "Kan ikke slettes, når deltagere er tjekket ind." };
    }

    const { _count, ...before } = group;
    void _count;
    await tx.galge.deleteMany({ where: { ageGroupId: id } });
    await tx.ageGroup.delete({ where: { id } });
    const sync = await syncEventSetup(tx, group.eventId);
    await writeAuditLog(tx, { eventId: group.eventId, userId, action: "ageGroup.delete", entity: "AgeGroup", entityId: id, before });

    revalidatePath(PATH);
    return { ok: true, message: `"${group.name}" slettet.`, errors: sync.errors };
  });
}
