import { describe, expect, it } from "vitest";
import { registrationSchema } from "./registration";
import { registrationConfirmationEmail } from "@/lib/email";

describe("registrationSchema", () => {
  it("renser og normaliserer input", () => {
    const r = registrationSchema.parse({ name: "  Alma Hansen ", birthDate: "2020-03-15", email: " Mor@Example.COM " });
    expect(r).toEqual({ name: "Alma Hansen", birthDate: new Date("2020-03-15"), email: "mor@example.com" });
  });

  it("afviser fremtidig fødselsdato, ugyldig e-mail og for kort navn", () => {
    const r = registrationSchema.safeParse({ name: "A", birthDate: "2999-01-01", email: "ikke-en-mail" });
    expect(r.success).toBe(false);
    const fields = r.error!.issues.map((i) => i.path[0]).sort();
    expect(fields).toEqual(["birthDate", "email", "name"]);
  });
});

describe("registrationConfirmationEmail", () => {
  const mail = registrationConfirmationEmail({
    to: "mor@example.com",
    childName: "<script>alert(1)</script>",
    ticketNumber: "123456",
    ageGroupName: "7–9 år",
    eventName: "Cykelringridning 2027",
    eventDate: new Date("2027-06-19"),
  });

  it("har billetnummeret øverst og i emnet", () => {
    expect(mail.text.split("\n")[0]).toBe("Billetnummer: 123456");
    expect(mail.subject).toContain("123456");
    expect(mail.html.indexOf("123456")).toBeLessThan(mail.html.indexOf("tilmeldt"));
  });

  it("escaper navne i HTML", () => {
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });

  it("skriver datoen på dansk", () => {
    expect(mail.text).toContain("lørdag den 19. juni 2027");
  });
});
