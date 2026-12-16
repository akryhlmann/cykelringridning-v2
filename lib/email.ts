// Afsendelse af e-mail via Resend (https://resend.com) — kun et HTTP-kald, ingen SDK.
// Uden RESEND_API_KEY (lokal udvikling) logges mailen i konsollen i stedet.

export type Email = { to: string; subject: string; html: string; text: string };

export async function sendEmail(email: Email): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Cykelringridning <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(`[e-mail ikke sendt — RESEND_API_KEY mangler]\nTil: ${email.to}\nEmne: ${email.subject}\n\n${email.text}`);
    return { ok: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, ...email }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { ok: false, error: `Resend svarede ${res.status}: ${await res.text()}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function registrationConfirmationEmail(p: {
  to: string;
  childName: string;
  ticketNumber: string;
  ageGroupName: string;
  eventName: string;
  eventDate: Date;
}): Email {
  const date = p.eventDate.toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const text = [
    `Billetnummer: ${p.ticketNumber}`,
    "",
    `${p.childName} er tilmeldt ${p.eventName} ${date} i aldersgruppen ${p.ageGroupName}.`,
    "",
    "Vis billetnummeret ved check-in på dagen. Barnet får et armbånd med galgenummer og deltagernummer.",
    "",
    "Deltageroplysninger slettes efter arrangementet.",
  ].join("\n");

  const html = `<!doctype html><html lang="da"><body style="font-family:Arial,sans-serif;color:#18181b">
  <p style="font-size:14px;color:#52525b;margin:0">Billetnummer</p>
  <p style="font-size:40px;font-weight:bold;letter-spacing:4px;margin:4px 0 24px">${escapeHtml(p.ticketNumber)}</p>
  <p><strong>${escapeHtml(p.childName)}</strong> er tilmeldt ${escapeHtml(p.eventName)} ${escapeHtml(date)} i aldersgruppen <strong>${escapeHtml(p.ageGroupName)}</strong>.</p>
  <p>Vis billetnummeret ved check-in på dagen. Barnet får et armbånd med galgenummer og deltagernummer.</p>
  <p style="font-size:12px;color:#71717a">Deltageroplysninger slettes efter arrangementet.</p>
</body></html>`;

  return { to: p.to, subject: `Billetnummer ${p.ticketNumber} — ${p.childName} er tilmeldt ${p.eventName}`, html, text };
}
