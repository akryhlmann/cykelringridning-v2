import { z } from "zod";

/** Validering af en tilmelding — fælles for den offentlige formular og admin. */
export const registrationSchema = z.object({
  name: z.string().trim().min(2, "Skriv barnets fulde navn").max(100, "Navnet er for langt"),
  birthDate: z.iso
    .date("Vælg en gyldig fødselsdato")
    .transform((d) => new Date(d))
    .refine((d) => d.getTime() <= Date.now(), "Fødselsdatoen ligger i fremtiden"),
  // Trim før validering: mobiltastaturer tilføjer ofte et mellemrum efter autofuldførelse.
  email: z.string().trim().toLowerCase().max(200, "E-mailen er for lang").pipe(z.email("Skriv en gyldig e-mailadresse")),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
