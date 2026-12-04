import "server-only";

import { z } from "zod";

/**
 * Variáveis de ambiente do servidor, validadas com Zod.
 *
 * A validação é preguiçosa (no primeiro `env()`), não na carga do módulo: o `next build`
 * do Dockerfile roda sem as variáveis de runtime, e páginas que não usam banco não podem
 * quebrar por falta delas.
 *
 * Variáveis de fases futuras ficam opcionais até a fase delas; quando presentes, já são
 * validadas. Ao ligar uma fase, troque `.optional()` por obrigatória.
 * Modelo completo em `.env.example`.
 */

const postgresUrl = z
  .url()
  .refine((value) => /^postgres(ql)?:\/\//.test(value), "precisa começar com postgres:// ou postgresql://");

/** Segredo para HMAC/assinatura: pelo menos 32 caracteres. */
const secret = z.string().min(32, "precisa ter pelo menos 32 caracteres");

/** Chave AES-256: 32 bytes em base64. */
const aes256Key = z
  .string()
  .refine((value) => Buffer.from(value, "base64").length === 32, "precisa ser 32 bytes em base64 (openssl rand -base64 32)");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.url().default("https://assinavip.battomic.com"),

  // Fase 1: banco. O app usa só o papel de runtime; a URL de migration fica com o script de migrate.
  DATABASE_URL: postgresUrl,
  DATABASE_MIGRATION_URL: postgresUrl.optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),

  // Fase 3: carrinho de visitante (cookie assinado).
  CART_COOKIE_SECRET: secret.optional(),

  // Fase 4: credenciais criptografadas (AES-256-GCM).
  CREDENTIALS_ENCRYPTION_KEY: aes256Key.optional(),

  // Fase 5: Mercado Pago.
  MP_ACCESS_TOKEN: z.string().min(1).optional(),
  MP_WEBHOOK_SECRET: z.string().min(1).optional(),
  NEXT_PUBLIC_MP_PUBLIC_KEY: z.string().min(1).optional(),

  // Fase 6: e-mail transacional (SMTP).
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),

  // Fase 7: sessão do painel /admin.
  ADMIN_SESSION_SECRET: secret.optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Valida um objeto de ambiente. A mensagem de erro lista só nomes de variáveis e o
 * motivo, nunca os valores (que podem ser segredos).
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // Variável vazia conta como ausente: o compose às vezes entrega "" em vez de não definir.
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = envSchema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(raiz)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Variáveis de ambiente inválidas:\n${problems}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** Ambiente validado do processo. Lança erro na primeira chamada se algo estiver errado. */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
