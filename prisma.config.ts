import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
    // Kun til `migrate dev`. Påkrævet med `prisma dev` (PGlite har kun én database).
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
