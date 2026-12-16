import { randomInt } from "node:crypto";

/**
 * Genererer et 6-cifret billetnummer, der ikke allerede er brugt.
 * 6 cifre er nemme at læse op ved check-in og giver rigeligt med plads til ~300 deltagere.
 */
export function generateTicketNumber(existing: Set<string>): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = String(randomInt(100000, 1000000));
    if (!existing.has(candidate)) return candidate;
  }
  throw new Error("Kunne ikke finde et ledigt billetnummer");
}
