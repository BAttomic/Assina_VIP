/**
 * Aplica as migrations de `drizzle/` com o papel DONO do schema (DATABASE_MIGRATION_URL).
 *
 *   npm run db:migrate
 *
 * Usa o migrator do drizzle-orm (não o drizzle-kit), para poder rodar também onde só houver
 * as dependências de produção. Em produção, só com confirmação explícita (docs/banco-de-dados.md).
 */
import { loadEnvConfig } from "@next/env";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

loadEnvConfig(process.cwd());

async function main() {
  const url = process.env.DATABASE_MIGRATION_URL;
  if (!url) {
    throw new Error("Defina DATABASE_MIGRATION_URL (papel dono do schema) para rodar migrations.");
  }

  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle({ client }), { migrationsFolder: "./drizzle" });
    console.log("Migrations aplicadas.");
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
