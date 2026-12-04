import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Mesmo carregamento de .env* que o Next faz (recomendação do guia de env vars do Next 16).
loadEnvConfig(process.cwd());

/**
 * drizzle-kit gera e inspeciona migrations com o papel DONO do schema (DATABASE_MIGRATION_URL).
 * Cada módulo declara as próprias tabelas em `src/server/modules/<modulo>/schema.ts`.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/modules/*/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_MIGRATION_URL ?? "",
  },
  strict: true,
  verbose: true,
});
