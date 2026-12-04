# Banco de dados

PostgreSQL 16, acessado pelo **Drizzle ORM** com o driver **postgres.js**. Migrations com `drizzle-kit`.

## Dois papéis

| Papel | Nome padrão | Usado por | Pode |
|---|---|---|---|
| Dono do schema | `assina_user` (`PG_APP_USER`) | `npm run db:migrate`, `drizzle-kit` | DDL (criar, alterar, apagar tabelas) |
| Runtime | `assina_app` (`PG_RUNTIME_USER`) | O app (Next.js e, depois, o worker) | Só `SELECT`, `INSERT`, `UPDATE`, `DELETE` e usar sequências |

- O app conecta **só** com `DATABASE_URL` (runtime). Uma injeção de SQL no app não consegue apagar ou alterar tabelas.
- `DATABASE_MIGRATION_URL` (dono) fica fora do app. Só os scripts de migration a leem.
- Tabelas novas criadas pelo dono já nascem com permissão para o runtime (`ALTER DEFAULT PRIVILEGES`).
- O CI cria os dois papéis num Postgres 16 real e confere que o runtime **não** faz DDL (`.github/workflows/ci.yml`, job `postgres-init`).

### Como os papéis são criados

- **Volume novo** (dev ou um banco recriado): `init/postgres-init.sh` cria os dois no primeiro boot. Nomes e senhas entram como variáveis do `psql` (`-v` + `:'var'`), nunca coladas no SQL.
- **Produção já inicializada:** o init não roda de novo. O papel de runtime é criado à mão com `scripts/db/create-runtime-role.sql`. **Só com confirmação do responsável**, porque mexe em produção:

```bash
# No host, como root. Gere a senha e cadastre-a ANTES no Dokploy (PG_RUNTIME_PASSWORD e DATABASE_URL).
C=$(docker ps --filter name=assinavip-postgres --format '{{.Names}}' | head -n1)
docker cp scripts/db/create-runtime-role.sql "$C":/tmp/role.sql
read -rs PW   # cola a senha (não fica no histórico do shell)
docker exec -i -e PW="$PW" "$C" sh -c 'psql -U postgres -d assina_vip \
  -v owner=assina_user -v runtime_user=assina_app -v app_db=assina_vip -v runtime_pw="$PW" \
  -f /tmp/role.sql && rm /tmp/role.sql'
unset PW
```

## Desenvolvimento local

Precisa de Docker. O Postgres de dev é separado do de produção:

```bash
cp .env.example .env.local     # as URLs de banco já batem com o compose de dev
npm run db:dev:up              # Postgres 16 em 127.0.0.1:5433 (docker-compose.dev.yml)
npm run db:migrate             # aplica drizzle/ com o papel dono
npm run db:studio              # navegador de dados do drizzle-kit
npm run db:dev:down
```

As senhas do compose de dev são públicas e só valem para a máquina local.

## Migrations

1. Altere o `schema.ts` do módulo dono da tabela (`src/server/modules/<modulo>/schema.ts`).
2. `npm run db:generate` gera o SQL em `drizzle/`. **Revise o SQL** antes de commitar.
3. `npm run db:migrate` aplica no banco de dev.
4. Commite `schema.ts` e a pasta `drizzle/` juntos, no mesmo PR.

**Produção:** migration em produção só com confirmação explícita, depois do backup do dia (ver [backup-e-restauracao.md](backup-e-restauracao.md)). O fluxo automático (rodar `db:migrate` antes de subir o app novo) será definido na Fase 2, junto com a primeira tabela.

## Fronteiras entre módulos

Monólito modular (ver [arquitetura.md](arquitetura.md)). Cada módulo de `src/server/modules/` é dono das próprias tabelas:

```text
src/server/
├── env.ts                 # variáveis de ambiente validadas (Zod)
├── db/client.ts           # conexão (papel de runtime). Só módulos importam
└── modules/
    └── <modulo>/          # catalogo, estoque, carrinho, pedido, pagamento, assinatura, cupom, cliente
        ├── index.ts       # API pública: a única coisa que outros importam
        ├── schema.ts      # tabelas do módulo (Drizzle)
        └── …              # repositório, regras, testes
```

Regras, verificadas pelo ESLint (`no-restricted-imports`):

- Páginas, componentes, `lib` e `data` **não** importam `@/server/db`. Eles chamam a API de um módulo.
- Ninguém importa o interior de um módulo (`@/server/modules/pedido/schema`). Só `@/server/modules/pedido`.
- Um módulo não entra na pasta de outro por caminho relativo (`../estoque/...`).
- Um módulo **não faz query nas tabelas de outro**. Se Pedido precisa reservar estoque, chama a função pública de Estoque. Transações que cruzam módulos passam a transação (`tx`) pela API pública.

## Convenções de schema

- **Dinheiro em centavos inteiros** (`integer`, sufixo `_cents`: `price_cents`). Nunca `float`/`numeric` em JS.
- Datas em `timestamp with time zone`, gravadas em UTC (a conexão usa `TimeZone=UTC`).
- Nomes de tabela e coluna em inglês, `snake_case`, tabela no plural.
- Toda tabela tem `created_at`; as mutáveis têm `updated_at`.
