// Domænelogik for aldersgrupper, logiske/fysiske galger og armbåndsnumre.
// Rene funktioner uden database, så de kan testes og genbruges i seed, UI og print.

export type AgeGroupConfig = {
  id: string;
  name: string;
  minAge: number;
  maxAge: number;
  galgeCount: number;
  participantsPerGalge: number;
  heat: number;
  sortOrder: number;
};

export type PlannedGalge = {
  ageGroupId: string;
  /** Logisk galgenummer, fortløbende på tværs af aldersgrupper. */
  number: number;
  /** Fysisk galge i aldersgruppens afvikling. */
  physicalNumber: number;
  /** Første armbåndsnummer; galgen dækker participantsPerGalge numre herfra. */
  firstParticipantNumber: number;
  lastParticipantNumber: number;
};

/** Sorterer grupper efter afvikling og derefter sortOrder — rækkefølgen for nummerering. */
export function orderAgeGroups<T extends Pick<AgeGroupConfig, "heat" | "sortOrder">>(groups: T[]): T[] {
  return [...groups].sort((a, b) => a.heat - b.heat || a.sortOrder - b.sortOrder);
}

/** Returnerer fejlbeskeder (på dansk) for en opsætning. Tom liste = gyldig. */
export function validateSetup(groups: AgeGroupConfig[], physicalGalgeCount: number): string[] {
  const errors: string[] = [];

  if (physicalGalgeCount < 1) errors.push("Der skal være mindst én fysisk galge.");

  for (const g of groups) {
    if (g.minAge > g.maxAge) errors.push(`${g.name}: minimumsalder er større end maksimumsalder.`);
    if (g.galgeCount < 1) errors.push(`${g.name}: skal have mindst én galge.`);
    if (g.participantsPerGalge < 1) errors.push(`${g.name}: skal have plads til mindst én deltager per galge.`);
    if (g.heat < 1) errors.push(`${g.name}: afvikling skal være 1 eller højere.`);
  }

  const byAge = [...groups].sort((a, b) => a.minAge - b.minAge);
  for (let i = 1; i < byAge.length; i++) {
    if (byAge[i].minAge <= byAge[i - 1].maxAge) {
      errors.push(`${byAge[i - 1].name} og ${byAge[i].name} har overlappende aldre.`);
    }
  }

  const perHeat = new Map<number, number>();
  for (const g of groups) perHeat.set(g.heat, (perHeat.get(g.heat) ?? 0) + g.galgeCount);
  for (const [heat, count] of [...perHeat].sort((a, b) => a[0] - b[0])) {
    if (count > physicalGalgeCount) {
      errors.push(
        `Afvikling ${heat} bruger ${count} galger, men der er kun ${physicalGalgeCount} fysiske galger.`,
      );
    }
  }

  return errors;
}

/**
 * Beregner alle logiske galger for en opsætning.
 * - Logiske numre er fortløbende i rækkefølgen (afvikling, sortOrder).
 * - Fysiske numre starter forfra ved 1 i hver afvikling.
 * - Armbåndsnumre er fortløbende inden for aldersgruppen: galge k dækker k*kapacitet+1 …
 */
export function planGalger(groups: AgeGroupConfig[]): PlannedGalge[] {
  const result: PlannedGalge[] = [];
  let logical = 1;
  const physicalUsed = new Map<number, number>();

  for (const g of orderAgeGroups(groups)) {
    for (let k = 0; k < g.galgeCount; k++) {
      const physical = (physicalUsed.get(g.heat) ?? 0) + 1;
      physicalUsed.set(g.heat, physical);
      const first = k * g.participantsPerGalge + 1;
      result.push({
        ageGroupId: g.id,
        number: logical++,
        physicalNumber: physical,
        firstParticipantNumber: first,
        lastParticipantNumber: first + g.participantsPerGalge - 1,
      });
    }
  }
  return result;
}

/** Alder i hele år på en given dato (konkurrencedagen). */
export function ageOnDate(birthDate: Date, onDate: Date): number {
  let age = onDate.getUTCFullYear() - birthDate.getUTCFullYear();
  const beforeBirthday =
    onDate.getUTCMonth() < birthDate.getUTCMonth() ||
    (onDate.getUTCMonth() === birthDate.getUTCMonth() && onDate.getUTCDate() < birthDate.getUTCDate());
  if (beforeBirthday) age--;
  return age;
}

/** Finder aldersgruppen for en fødselsdato, eller undefined hvis ingen passer. */
export function findAgeGroup<T extends Pick<AgeGroupConfig, "minAge" | "maxAge">>(
  groups: T[],
  birthDate: Date,
  eventDate: Date,
): T | undefined {
  const age = ageOnDate(birthDate, eventDate);
  return groups.find((g) => age >= g.minAge && age <= g.maxAge);
}

export type GalgeOccupancy = {
  id: string;
  number: number;
  firstParticipantNumber: number;
  capacity: number;
  /** Armbåndsnumre, der allerede er udleveret fra galgens bundt. */
  takenNumbers: number[];
};

export type Slot = { galgeId: string; galgeNumber: number; participantNumber: number };

/**
 * Foreslår galge og armbåndsnummer ved check-in: galgen med færrest deltagere
 * (ved lighed laveste galgenummer), og laveste ledige nummer i galgens bundt.
 * Returnerer undefined, hvis aldersgruppen er fuld.
 */
export function suggestSlot(galger: GalgeOccupancy[]): Slot | undefined {
  const candidates = galger
    .filter((g) => g.takenNumbers.length < g.capacity)
    .sort((a, b) => a.takenNumbers.length - b.takenNumbers.length || a.number - b.number);

  for (const g of candidates) {
    const taken = new Set(g.takenNumbers);
    for (let n = g.firstParticipantNumber; n < g.firstParticipantNumber + g.capacity; n++) {
      if (!taken.has(n)) return { galgeId: g.id, galgeNumber: g.number, participantNumber: n };
    }
  }
  return undefined;
}
