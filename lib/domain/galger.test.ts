import { describe, expect, it } from "vitest";
import {
  ageOnDate,
  findAgeGroup,
  planGalger,
  suggestSlot,
  validateSetup,
  type AgeGroupConfig,
} from "./galger";

// Opsætningen fra event 2026 (se kravspecifikationen).
const setup2026: AgeGroupConfig[] = [
  { id: "orange", name: "0–6 år", minAge: 0, maxAge: 6, galgeCount: 10, participantsPerGalge: 10, heat: 1, sortOrder: 0 },
  { id: "gul", name: "7–9 år", minAge: 7, maxAge: 9, galgeCount: 4, participantsPerGalge: 15, heat: 2, sortOrder: 2 },
  { id: "groen", name: "10–14 år", minAge: 10, maxAge: 14, galgeCount: 5, participantsPerGalge: 15, heat: 2, sortOrder: 1 },
];

describe("planGalger", () => {
  const plan = planGalger(setup2026);

  it("giver 19 logiske galger nummereret fortløbende", () => {
    expect(plan.map((g) => g.number)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
  });

  it("matcher 2026-armbåndene: orange 1–10, grøn 11–15, gul 16–19", () => {
    const groupOf = (n: number) => plan.find((g) => g.number === n)!.ageGroupId;
    expect(groupOf(1)).toBe("orange");
    expect(groupOf(10)).toBe("orange");
    expect(groupOf(11)).toBe("groen");
    expect(groupOf(15)).toBe("groen");
    expect(groupOf(16)).toBe("gul");
    expect(groupOf(19)).toBe("gul");
  });

  it("nummererer armbånd fortløbende inden for aldersgruppen", () => {
    const g2 = plan.find((g) => g.number === 2)!;
    expect([g2.firstParticipantNumber, g2.lastParticipantNumber]).toEqual([11, 20]);
    const g12 = plan.find((g) => g.number === 12)!;
    expect([g12.firstParticipantNumber, g12.lastParticipantNumber]).toEqual([16, 30]);
    const g19 = plan.find((g) => g.number === 19)!;
    expect([g19.firstParticipantNumber, g19.lastParticipantNumber]).toEqual([46, 60]);
  });

  it("starter fysiske galger forfra i hver afvikling", () => {
    const phys = (n: number) => plan.find((g) => g.number === n)!.physicalNumber;
    expect(phys(10)).toBe(10);
    expect(phys(11)).toBe(1);
    expect(phys(15)).toBe(5);
    expect(phys(16)).toBe(6);
    expect(phys(19)).toBe(9);
  });
});

describe("validateSetup", () => {
  it("godkender 2026-opsætningen", () => {
    expect(validateSetup(setup2026, 10)).toEqual([]);
  });

  it("afviser en afvikling med flere galger end fysiske galger", () => {
    const tooMany = setup2026.map((g) => (g.id === "gul" ? { ...g, galgeCount: 6 } : g));
    expect(validateSetup(tooMany, 10)).toEqual([
      "Afvikling 2 bruger 11 galger, men der er kun 10 fysiske galger.",
    ]);
  });

  it("afviser overlappende aldre", () => {
    const overlap = setup2026.map((g) => (g.id === "gul" ? { ...g, minAge: 6 } : g));
    expect(validateSetup(overlap, 10)).toContain("0–6 år og 7–9 år har overlappende aldre.");
  });
});

describe("ageOnDate / findAgeGroup", () => {
  const eventDate = new Date("2027-06-20");

  it("tæller ikke fødselsdagen med før den er nået", () => {
    expect(ageOnDate(new Date("2020-06-21"), eventDate)).toBe(6);
    expect(ageOnDate(new Date("2020-06-20"), eventDate)).toBe(7);
  });

  it("finder den rigtige aldersgruppe", () => {
    expect(findAgeGroup(setup2026, new Date("2021-01-01"), eventDate)?.id).toBe("orange");
    expect(findAgeGroup(setup2026, new Date("2019-01-01"), eventDate)?.id).toBe("gul");
    expect(findAgeGroup(setup2026, new Date("2015-01-01"), eventDate)?.id).toBe("groen");
    expect(findAgeGroup(setup2026, new Date("2012-01-01"), eventDate)).toBeUndefined(); // 15 år
    expect(findAgeGroup(setup2026, new Date("2005-01-01"), eventDate)).toBeUndefined();
  });
});

describe("suggestSlot", () => {
  const galger = [
    { id: "a", number: 1, firstParticipantNumber: 1, capacity: 3, takenNumbers: [1] },
    { id: "b", number: 2, firstParticipantNumber: 4, capacity: 3, takenNumbers: [] },
  ];

  it("vælger galgen med færrest deltagere og laveste ledige nummer", () => {
    expect(suggestSlot(galger)).toEqual({ galgeId: "b", galgeNumber: 2, participantNumber: 4 });
  });

  it("vælger laveste galgenummer ved lighed og udfylder huller", () => {
    const even = [
      { ...galger[0], takenNumbers: [2] },
      { ...galger[1], takenNumbers: [4] },
    ];
    expect(suggestSlot(even)).toEqual({ galgeId: "a", galgeNumber: 1, participantNumber: 1 });
  });

  it("returnerer undefined, når gruppen er fuld", () => {
    const full = [
      { ...galger[0], takenNumbers: [1, 2, 3] },
      { ...galger[1], takenNumbers: [4, 5, 6] },
    ];
    expect(suggestSlot(full)).toBeUndefined();
  });
});
