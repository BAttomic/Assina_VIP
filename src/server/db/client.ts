import "server-only";

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/server/env";

/**
 * Conexão do app com o Postgres, sempre com o papel de RUNTIME (DATABASE_URL), que não tem DDL.
 *
 * Só módulos de domínio (`src/server/modules/<modulo>/`) importam isto, e cada um só toca as
 * próprias tabelas. Páginas e componentes falam com os módulos, nunca com o banco (regra no ESLint).
 *
 * A conexão é criada no primeiro uso e reaproveitada. Em desenvolvimento fica em `globalThis`
 * para o hot reload não abrir um pool novo a cada edição.
 */

type Database = PostgresJsDatabase;

const globalForDb = globalThis as typeof globalThis & { assinaDb?: Database };

export function db(): Database {
  if (globalForDb.assinaDb) return globalForDb.assinaDb;

  const { DATABASE_URL, DATABASE_POOL_MAX } = env();
  const client = postgres(DATABASE_URL, {
    max: DATABASE_POOL_MAX,
    // Tudo em UTC no banco; a conversão para America/Sao_Paulo é na exibição.
    connection: { TimeZone: "UTC", application_name: "assina-vip" },
  });
  const database = drizzle({ client });

  globalForDb.assinaDb = database;
  return database;
}
