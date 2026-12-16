import type { EventStatus } from "@/lib/generated/prisma/enums";

export const eventStatusLabels: Record<EventStatus, string> = {
  CLOSED: "Lukket",
  REGISTRATION_OPEN: "Tilmelding åben",
  CHECK_IN: "Check-in",
  RUNNING: "Kørende",
  ENDED: "Afsluttet",
};

export const eventStatusOrder: EventStatus[] = [
  "CLOSED",
  "REGISTRATION_OPEN",
  "CHECK_IN",
  "RUNNING",
  "ENDED",
];
