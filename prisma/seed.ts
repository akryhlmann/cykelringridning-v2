// Udviklingsdata: event 2027 med opsætningen fra 2026 og fiktive tilmeldinger.
// Kør med `npx prisma db seed`. Sletter eksisterende data først.
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { findAgeGroup, planGalger, validateSetup } from "../lib/domain/galger";
import { generateTicketNumber } from "../lib/domain/ticket";

const ageGroups = [
  { name: "0–6 år", minAge: 0, maxAge: 6, colorName: "Orange", colorHex: "#F28C28", galgeCount: 10, participantsPerGalge: 10, heat: 1, sortOrder: 0 },
  { name: "10–14 år", minAge: 10, maxAge: 14, colorName: "Grøn", colorHex: "#2E9E4F", galgeCount: 5, participantsPerGalge: 15, heat: 2, sortOrder: 1 },
  { name: "7–9 år", minAge: 7, maxAge: 9, colorName: "Gul", colorHex: "#F2C94C", galgeCount: 4, participantsPerGalge: 15, heat: 2, sortOrder: 2 },
];

const firstNames = ["Alma", "Bo", "Clara", "Dina", "Emil", "Frida", "Gustav", "Hugo", "Ida", "Johan", "Karla", "Lukas", "Mille", "Noah", "Olivia", "Philip", "Rosa", "Storm", "Tilde", "Vigga"];
const lastNames = ["Testesen", "Prøvemand", "Eksempelsen", "Demosen"];

async function main() {
  await prisma.$transaction([
    prisma.event.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const eventDate = new Date("2027-06-19");
  const event = await prisma.event.create({
    data: {
      name: "Cykelringridning 2027",
      date: eventDate,
      status: "REGISTRATION_OPEN",
      physicalGalgeCount: 10,
      ageGroups: { create: ageGroups },
    },
    include: { ageGroups: true },
  });

  const errors = validateSetup(event.ageGroups, event.physicalGalgeCount);
  if (errors.length) throw new Error(`Ugyldig opsætning:\n${errors.join("\n")}`);

  await prisma.galge.createMany({
    data: planGalger(event.ageGroups).map((g) => ({
      eventId: event.id,
      ageGroupId: g.ageGroupId,
      number: g.number,
      physicalNumber: g.physicalNumber,
      firstParticipantNumber: g.firstParticipantNumber,
    })),
  });

  await prisma.user.createMany({
    data: [
      { email: "admin@example.com", name: "Admin", role: "ADMIN" },
      { email: "overdommer@example.com", name: "Overdommer", role: "CHIEF_JUDGE" },
      { email: "checkin@example.com", name: "Check-in", role: "CHECK_IN_HELPER" },
    ],
  });

  // 60 fiktive deltagere fordelt over alle aldre, tilmeldt over 30 dage.
  const tickets = new Set<string>();
  const registrations = Array.from({ length: 60 }, (_, i) => {
    const birthDate = new Date(Date.UTC(2013 + (i % 14), i % 12, 1 + (i % 28)));
    const group = findAgeGroup(event.ageGroups, birthDate, eventDate);
    if (!group) throw new Error(`Ingen aldersgruppe til ${birthDate.toISOString()}`);
    const ticketNumber = generateTicketNumber(tickets);
    tickets.add(ticketNumber);
    return {
      eventId: event.id,
      ageGroupId: group.id,
      name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
      birthDate,
      email: `forælder${i + 1}@example.com`,
      ticketNumber,
      createdAt: new Date(Date.UTC(2027, 4, 1 + (i % 30), 18)),
    };
  });
  await prisma.registration.createMany({ data: registrations });

  const galgeCount = await prisma.galge.count();
  console.log(`Seedet "${event.name}": ${event.ageGroups.length} aldersgrupper, ${galgeCount} galger, ${registrations.length} tilmeldinger.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
