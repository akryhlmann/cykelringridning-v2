import type { z } from "zod";

/** Fælles resultat fra server actions, som formularerne viser. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: string[];
  fieldErrors?: Record<string, string>;
};

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0]);
    out[key] ??= issue.message;
  }
  return out;
}
