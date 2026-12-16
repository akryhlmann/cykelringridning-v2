import { connection } from "next/server";
import type { UserRole } from "@/lib/generated/prisma/client";

/**
 * Midlertidig adgangskontrol, indtil login er implementeret.
 *
 * Under udvikling er alle admin-funktioner åbne. I produktion afvises alt,
 * så systemet aldrig ved en fejl deployes uden login foran admin-siderne.
 * Erstattes af rigtig session-kontrol, når auth-løsningen er valgt.
 */
export async function requireRole(...roles: UserRole[]): Promise<{ userId: string | null }> {
  await connection(); // adgang afgøres altid per request — aldrig ved prerendering
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Login er endnu ikke implementeret (kræver rolle: ${roles.join(", ")})`);
  }
  return { userId: null };
}
