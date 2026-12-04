#!/bin/bash
# Roda SÓ no primeiro boot do Postgres (volume vazio). Cria dois papéis:
#   APP_USER          dono do database e do schema: roda migrations (DDL), não é superusuário.
#   APP_RUNTIME_USER  usado pelo app: só lê e escreve dados (DML), sem DDL.
# Senhas e nomes entram como variáveis do psql (-v), interpoladas com :'var' (literal) e
# :"var" (identificador). Nada de senha colada em SQL. O heredoc é entre aspas ('EOSQL')
# para o bash não expandir nada.
# Produção já inicializada: use scripts/db/create-runtime-role.sql (docs/banco-de-dados.md).
set -eo pipefail

: "${APP_DB:?APP_DB não definido}"
: "${APP_USER:?APP_USER não definido}"
: "${APP_PASSWORD:?APP_PASSWORD não definido}"
: "${APP_RUNTIME_USER:?APP_RUNTIME_USER não definido}"
: "${APP_RUNTIME_PASSWORD:?APP_RUNTIME_PASSWORD não definido}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -v app_db="$APP_DB" \
  -v app_user="$APP_USER" -v app_pw="$APP_PASSWORD" \
  -v runtime_user="$APP_RUNTIME_USER" -v runtime_pw="$APP_RUNTIME_PASSWORD" <<-'EOSQL'
  CREATE ROLE :"app_user" LOGIN PASSWORD :'app_pw';
  CREATE ROLE :"runtime_user" LOGIN PASSWORD :'runtime_pw';
  CREATE DATABASE :"app_db" OWNER :"app_user";
  REVOKE ALL ON DATABASE :"app_db" FROM PUBLIC;
  GRANT CONNECT ON DATABASE :"app_db" TO :"runtime_user";
EOSQL

# Permissões dentro do database: mesmo SQL que se roda à mão em produção.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$APP_DB" \
  -v owner="$APP_USER" -v runtime_user="$APP_RUNTIME_USER" <<-'EOSQL'
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
  GRANT USAGE ON SCHEMA public TO :"runtime_user";
  ALTER DEFAULT PRIVILEGES FOR ROLE :"owner" IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"runtime_user";
  ALTER DEFAULT PRIVILEGES FOR ROLE :"owner" IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO :"runtime_user";
EOSQL
