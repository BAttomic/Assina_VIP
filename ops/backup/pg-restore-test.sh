#!/bin/bash
# Teste de restauração: baixa o backup mais recente (ou o informado), descriptografa e restaura
# num Postgres 16 TEMPORÁRIO, sem rede, que é apagado no fim. Não toca o banco de produção.
#
#   sudo ops/backup/pg-restore-test.sh                       # último backup
#   sudo ops/backup/pg-restore-test.sh assina_vip-<data>.dump.enc
#
# Registre cada teste (data, arquivo, resultado) em docs/backup-e-restauracao.md.
set -euo pipefail
umask 077

KEY_FILE="${KEY_FILE:-/root/.config/assinavip-backup.key}"
RCLONE_CONF_DIR="${RCLONE_CONF_DIR:-/root/.config/rclone}"
RCLONE_IMAGE="${RCLONE_IMAGE:-rclone/rclone:1.75.2}"
REMOTE="${REMOTE:-r2:battomic-backups/assinavip/postgres}"
DB_NAME="${DB_NAME:-assina_vip}"

log() { printf '%s %s\n' "$(date -Is)" "$*"; }
rclone() { docker run --rm -v "${RCLONE_CONF_DIR}:/config/rclone:ro" "$RCLONE_IMAGE" "$@"; }

file="${1:-$(rclone lsf "$REMOTE" | sort | tail -n1)}"
[ -n "$file" ] || { log "ERRO: nenhum backup em ${REMOTE}"; exit 1; }

work="$(mktemp -d)"
name="assinavip-restore-test-$$"
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT

log "Baixando ${file}"
rclone cat "${REMOTE}/${file}" \
  | openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass "file:${KEY_FILE}" > "${work}/db.dump"
log "Descriptografado: $(stat -c %s "${work}/db.dump") bytes"

docker run -d --name "$name" --network none \
  -e POSTGRES_PASSWORD="$(openssl rand -hex 16)" -e POSTGRES_DB="$DB_NAME" \
  postgres:16-alpine >/dev/null
for _ in $(seq 1 30); do
  docker exec "$name" pg_isready -U postgres -d "$DB_NAME" >/dev/null 2>&1 && break
  sleep 1
done

docker cp "${work}/db.dump" "${name}:/tmp/db.dump"
docker exec "$name" pg_restore -U postgres -d "$DB_NAME" --no-owner --exit-on-error /tmp/db.dump
docker exec "$name" psql -U postgres -d "$DB_NAME" -q -c "ANALYZE"
log "Restaurado. Tabelas e linhas:"
docker exec "$name" psql -U postgres -d "$DB_NAME" -At -c \
  "SELECT schemaname || '.' || relname || ' ' || n_live_tup FROM pg_stat_user_tables ORDER BY 1"
log "Teste de restauração OK (${file})."
