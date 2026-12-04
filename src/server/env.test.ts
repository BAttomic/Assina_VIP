import { describe, expect, it } from "vitest";

import { parseEnv } from "@/server/env";

const base = {
  DATABASE_URL: "postgres://assina_app:senha@localhost:5433/assina_vip",
};

describe("parseEnv", () => {
  it("aceita o mínimo e aplica os padrões", () => {
    const env = parseEnv(base);
    expect(env.DATABASE_POOL_MAX).toBe(10);
    expect(env.NODE_ENV).toBe("development");
    expect(env.NEXT_PUBLIC_APP_URL).toBe("https://assinavip.battomic.com");
  });

  it("exige DATABASE_URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("trata variável vazia como ausente", () => {
    expect(() => parseEnv({ DATABASE_URL: "" })).toThrow(/DATABASE_URL/);
    expect(parseEnv({ ...base, MP_ACCESS_TOKEN: "" }).MP_ACCESS_TOKEN).toBeUndefined();
  });

  it("recusa URL que não é do Postgres", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://u:p@h/db" })).toThrow(/DATABASE_URL/);
  });

  it("não vaza o valor da variável na mensagem de erro", () => {
    const secretValue = "segredo-curto";
    expect(() => parseEnv({ ...base, ADMIN_SESSION_SECRET: secretValue })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining(secretValue) }),
    );
  });

  it("valida a chave AES-256 como 32 bytes em base64", () => {
    const valid = Buffer.alloc(32, 1).toString("base64");
    expect(parseEnv({ ...base, CREDENTIALS_ENCRYPTION_KEY: valid }).CREDENTIALS_ENCRYPTION_KEY).toBe(valid);
    const short = Buffer.alloc(16, 1).toString("base64");
    expect(() => parseEnv({ ...base, CREDENTIALS_ENCRYPTION_KEY: short })).toThrow(/CREDENTIALS_ENCRYPTION_KEY/);
  });
});
