-- Cria o papel de RUNTIME num banco que já foi inicializado (produção: o init só roda no 1º boot).
-- Idempotente nas permissões; o CREATE ROLE falha se o papel já existir (aí pule para o resto).
--
-- Rodar como superusuário, conectado ao database do app. Passo a passo e cuidados com a senha
-- em docs/banco-de-dados.md. NÃO rodar em produção sem confirmação.
--
-- Variáveis (psql -v): owner, runtime_user, runtime_pw, app_db

\set ON_ERROR_STOP on

CREATE ROLE :"runtime_user" LOGIN PASSWORD :'runtime_pw';

REVOKE ALL ON DATABASE :"app_db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"app_db" TO :"runtime_user";

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"runtime_user";

-- Tabelas e sequências que já existirem.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO :"runtime_user";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO :"runtime_user";

-- Tabelas e sequências que o dono criar daqui em diante (migrations).
ALTER DEFAULT PRIVILEGES FOR ROLE :"owner" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"owner" IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO :"runtime_user";
