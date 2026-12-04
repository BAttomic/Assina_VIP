# Deploy e infraestrutura

## Visão geral

| Item | Valor |
|---|---|
| Plataforma | Dokploy, projeto `assina_vip` |
| Domínio | `https://assinavip.battomic.com` (Traefik + Let's Encrypt) |
| Origem do build | Repositório no GitHub, branch `main` |
| App | `docker-compose.yml`: Next.js standalone na porta 3000 |
| Banco | `docker-compose.db.yml`: PostgreSQL 16, deploy separado |

A branch `main` é a que o Dokploy builda. **Nunca dê push direto na `main`:** trabalhe em branch e abra PR. O CI (`.github/workflows/ci.yml`) roda lint, typecheck, testes e build em todo PR.

> **Armadilha:** os **dois** compose (app e banco) têm autoDeploy na `main` e, sem *watch paths*, **qualquer merge redeploya também o Postgres** (reinício de alguns segundos). Se uma variável `:?` do `docker-compose.db.yml` faltar no Environment, o deploy do banco **aborta**. Configure no Dokploy, no compose do banco, *watch paths* `docker-compose.db.yml` e `init/**`.

## Imagem do app (`Dockerfile`)

Build em três estágios sobre `node:22-alpine`:

1. **deps:** `npm ci`.
2. **builder:** `npm run build`, que gera `.next/standalone` graças ao `output: "standalone"` do `next.config.ts`.
3. **runner:** copia só `public/`, `.next/standalone` e `.next/static`, e roda `node server.js` como o usuário `nextjs` (uid 1001).

Variáveis fixas na imagem: `NODE_ENV=production`, `PORT=3000`, `HOSTNAME=0.0.0.0`, `TZ=America/Sao_Paulo`, telemetria do Next desligada.

O `.dockerignore` deixa fora da imagem `docs/`, `rascunhos_anotacoes/`, arquivos `.env*` (exceto `.env.example`), os compose e a própria configuração Docker.

## Variáveis de ambiente

Configuradas na aba **Environment** do Dokploy. O Dokploy grava essa aba num `.env` ao lado do compose, e o compose do app carrega esse arquivo com `env_file`.

| Variável | Onde | Observação |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | App (build arg) | Variáveis `NEXT_PUBLIC_*` são embutidas no bundle **na hora do build**. Mudar o valor exige rebuild, não só restart |
| `PG_SUPER_USER` | Banco | Superusuário do Postgres |
| `PG_SUPER_PASSWORD` | Banco | |
| `PG_APP_USER` | Banco | Dono do database e do schema (migrations) |
| `PG_APP_PASSWORD` | Banco | |
| `PG_RUNTIME_USER` | Banco | Papel de runtime do app, sem DDL (ver [banco-de-dados.md](banco-de-dados.md)) |
| `PG_RUNTIME_PASSWORD` | Banco | |
| `DATABASE_URL` | App | `postgres://<PG_RUNTIME_USER>:<senha>@assina-postgres:5432/assina_vip` |
| `DATABASE_MIGRATION_URL` | Só onde rodar migration | Mesma URL com o papel dono. **Não** cadastrar no app |
| Fases 3 a 7 | App | Ver `.env.example`: carrinho, chave das credenciais, Mercado Pago, SMTP, admin |

Os compose usam a sintaxe `${VAR:?mensagem}`. Se a variável faltar, o deploy **aborta** em vez de subir com string vazia.

O app valida as variáveis com Zod (`src/server/env.ts`) no primeiro uso, não no build: o `next build` roda sem elas. O modelo completo, com o que cada fase pede, está em `.env.example`.

## Banco (`docker-compose.db.yml`)

- Imagem `postgres:16-alpine`, volume `vol-assina-postgres`.
- **Sem porta exposta e sem saída para a internet.** Ele só existe na rede `net-assina-data`.
- Healthcheck com `pg_isready`.
- `init/postgres-init.sh` roda **só no primeiro boot**, com o volume vazio. Ele cria o papel **dono** do database `assina_vip` (migrations, sem ser superusuário) e o papel de **runtime** do app (sem DDL). Em produção, que já foi inicializada, o papel de runtime é criado à mão (ver [banco-de-dados.md](banco-de-dados.md)).
- Backup diário criptografado no R2: [backup-e-restauracao.md](backup-e-restauracao.md).

> **Armadilha:** se uma variável `PG_*` faltar no primeiro boot, o volume é inicializado sem o usuário do app e o script de init **nunca mais roda**. Para corrigir, crie o usuário manualmente via `psql` ou apague o volume (perdendo os dados).

O `.gitattributes` força final de linha LF em `*.sh`. Com CRLF, o bash do container quebra ao rodar o init.

## Redes

| Rede | Tipo | Quem usa |
|---|---|---|
| `net-assina-data` | Overlay `--internal`, sem egress | App e banco |
| `assinavip-projeto-syhs54` | Bridge criada pelo Dokploy (**Isolated Deployment** ligado no serviço Projeto) | App e Traefik. É a única entrada do app |

O app **não** fica na `dokploy-network`: assim não enxerga os outros apps da VPS, o painel nem o banco do Dokploy. O rótulo `traefik.docker.network` aponta para a rede isolada. Se o Isolated Deployment for desligado no Dokploy, o domínio para de funcionar.

A `net-assina-data` é externa e precisa ser criada **uma vez** no servidor, via SSH:

```bash
docker network create --driver overlay --attachable --internal net-assina-data
```

## Testar o build standalone localmente

O `next start` não é o caminho certo para testar `output: "standalone"`. Rode o servidor gerado, como a imagem faz:

```bash
npm run build
cp -r .next/static .next/standalone/.next/static
cp -r public .next/standalone/public
PORT=3000 node .next/standalone/server.js
```

Se a porta continuar ocupada depois de parar o servidor, procure processos `node` órfãos antes de subir de novo.
