# Backup e restauração do Postgres

Backup diário, criptografado, **fora do servidor** (Cloudflare R2), com teste de restauração registrado.

| Item | Valor |
|---|---|
| Script de backup | `ops/backup/pg-backup.sh` (roda no host, como root) |
| Script de teste de restauração | `ops/backup/pg-restore-test.sh` |
| Destino | `r2:battomic-backups/assinavip/postgres/` (mesmo padrão dos outros projetos da VPS) |
| Formato | `pg_dump -Fc` → `openssl` AES-256 (PBKDF2, 200k iterações) → `rclone rcat` |
| Frequência | Diária, 03:30 (America/Sao_Paulo) |
| Retenção | 30 dias |
| Chave | `/root/.config/assinavip-backup.key` (600), **com cópia fora do servidor** |

Por que criptografar: o banco terá e-mail e IP de clientes e as credenciais (já cifradas pelo app, mas com metadados). O bucket é privado, mas uma chave de R2 vazada não pode bastar para ler os dados.

## Instalação (uma vez, no host, como root)

1. Gerar a chave de criptografia e **guardar uma cópia no gerenciador de senhas do time**. Sem ela, os backups são inúteis:
   ```bash
   install -m 600 /dev/null /root/.config/assinavip-backup.key
   openssl rand -base64 48 > /root/.config/assinavip-backup.key
   ```
2. Copiar o script para um caminho fixo do host (não depender do checkout do repositório):
   ```bash
   install -m 700 ops/backup/pg-backup.sh /root/bin/assinavip-pg-backup.sh
   install -m 700 ops/backup/pg-restore-test.sh /root/bin/assinavip-pg-restore-test.sh
   ```
3. Rodar uma vez à mão e conferir o objeto no R2:
   ```bash
   /root/bin/assinavip-pg-backup.sh
   ```
4. Agendar diariamente às 03:30 (Schedules do Dokploy, no servidor, ou cron do root):
   ```cron
   30 3 * * * /root/bin/assinavip-pg-backup.sh >> /var/log/assinavip-backup.log 2>&1
   ```
5. Rodar o teste de restauração (abaixo) e registrar o resultado na tabela do fim.

## Teste de restauração

```bash
sudo /root/bin/assinavip-pg-restore-test.sh              # backup mais recente
sudo /root/bin/assinavip-pg-restore-test.sh <arquivo>    # um específico
```

O script baixa, descriptografa e restaura num Postgres 16 **temporário e sem rede**, lista as tabelas com a contagem de linhas e apaga tudo no fim. Não toca a produção.

**Quando testar:** depois da instalação, depois de cada fase que cria tabelas e, no mínimo, uma vez por mês.

## Restaurar em produção (desastre)

Só com confirmação do responsável. Sobrescreve dados.

1. Parar o app no Dokploy (evita escrita durante a restauração).
2. Baixar e descriptografar o backup escolhido, como no script de teste.
3. Restaurar no container de produção:
   ```bash
   C=$(docker ps --filter name=assinavip-postgres --format '{{.Names}}' | head -n1)
   docker cp db.dump "$C":/tmp/db.dump
   docker exec "$C" pg_restore -U postgres -d assina_vip --clean --if-exists --no-owner \
     --role=assina_user --exit-on-error /tmp/db.dump
   docker exec "$C" rm /tmp/db.dump
   ```
4. Conferir as permissões do papel de runtime (rodar de novo as partes `GRANT` de `scripts/db/create-runtime-role.sql`).
5. Subir o app e conferir um pedido de ponta a ponta.

## Registro dos testes de restauração

| Data | Backup | Resultado | Quem |
|---|---|---|---|
| — | — | Pendente: aguardando instalação no host | — |
