# Cykelringridning v2

Ny platform for Sønderborg Ringridning Børneland — tilmeldingssystem og pointtælling til cykelringridning for børn.

Dette er en fuld omskrivning af den eksisterende platform ([cykelringridning](https://github.com/akryhlmann/cykelringridning)) på Next.js + React + TypeScript.

## Kom i gang

```bash
npm install
npm run dev
```

Åbn [http://localhost:3000](http://localhost:3000) i browseren.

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

- **Frontend/Backend:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL + Prisma
- **Email:** Resend
- **AI:** Claude Vision API (skema-udlæsning)
- **Hosting:** Railway / Vercel
