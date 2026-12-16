# Cykelringridning v2

Ny platform for Sønderborg Ringridning Børneland — tilmeldingssystem og pointtælling til cykelringridning for børn.

Dette er en fuld omskrivning af den eksisterende platform ([cykelringridning](https://github.com/akryhlmann/cykelringridning)) på Next.js + React + TypeScript.

## Kom i gang

Kræver Node.js 20.19 eller nyere (22+ anbefales).

```bash
npm install                 # installerer og genererer Prisma-klienten
cp .env.example .env
npm run db:dev              # starter en lokal PostgreSQL (uden Docker)
npm run db:migrate          # opretter tabellerne
npm run db:seed             # fiktive udviklingsdata (event 2027, 19 galger, 60 tilmeldinger)
npm run dev
```

Åbn [http://localhost:3000](http://localhost:3000) i browseren.

Sider: `/tilmelding` (offentlig), `/admin/opsaetning`, `/admin/tilmeldinger`. Uden `RESEND_API_KEY` i `.env` skrives bekræftelsesmails i terminalen.

Øvrige kommandoer: `npm test` (enhedstest), `npm run db:studio` (se data i browseren), `npm run lint`, `npm run build`.

## Struktur

| Mappe | Indhold |
|---|---|
| `app/` | Next.js-sider og -routes (App Router) |
| `lib/domain/` | Ren domænelogik (galger, aldersgrupper, armbåndsnumre) med tests |
| `lib/prisma.ts` | Databaseklient |
| `prisma/` | Databaseskema, migrationer og seed |
| `docs/` | Kravspecifikation |

## Dokumentation

- [Kravspecifikation](docs/kravspecifikation.md)

## Tidslinje

| Milepæl | Tidspunkt |
|---|---|
| Kravspecifikation godkendt | December 2026 |
| Udvikling påbegyndes | Januar 2027 |
| Intern test | Forår 2027 |
| Produktionsbrug | Sommer 2027 |

## Tech-stak

- **Frontend/Backend:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL + Prisma 7
- **Email:** Resend
- **AI:** Claude Vision API (skema-udlæsning)
- **Hosting:** Railway / Vercel
