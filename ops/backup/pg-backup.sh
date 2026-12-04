#!/bin/bash
# Backup diário do Postgres do AssinaVIP para fora do servidor (Cloudflare R2), criptografado.
#
# Roda NO HOST, como root (agendado no Dokploy ou no cron do root). Segue o padrão dos outros
# projetos da VPS: rclone em container com /root/.config/rclone/rclone.conf → remote "r2".
# Guia completo (instalação, chave, restauração): docs/backup-e-restauracao.md
#
# Requisitos no host:
#   /root/.config/rclone/rclone.conf     com o remote r2 (já existe na VPS)
#   /root/.config/assinavip-backup.key   senha da criptografia (chmod 600). Cópia FORA do servidor.
set -euo pipefail
umask 077

CONTAINER_FILTER="${CONTAINER_FILTER:-assinavip-postgres}"   # nome do container no Swarm/Dokploy
DB_NAME="${DB_NAME:-assina_vip}"
DB_SUPERUSER="${DB_SUPERUSER:-postgres}"
KEY_FILE="${KEY_FILE:-/root/.config/assinavip-backup.key}"
RCLONE_CONF_DIR="${RCLONE_CONF_DIR:-/root/.config/rclone}"
RCLONE_IMAGE="${RCLONE_IMAGE:-rclone/rclone:1.75.2}"
REMOTE="${REMOTE:-r2:battomic-backups/assinavip/postgres}"
RETENTION="${RETENTION:-30d}"

log() { printf '%s %s\n' "$(date -Is)" "$*"; }

[ -s "$KEY_FILE" ] || { log "ERRO: chave de criptografia ausente em $KEY_FILE"; exit 1; }

container="$(docker ps --filter "name=${CONTAINER_FILTER}" --format '{{.Names}}' | head -n1)"
[ -n "$container" ] || { log "ERRO: nenhum container com nome contendo '${CONTAINER_FILTER}'"; exit 1; }

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
object="${REMOTE}/${DB_NAME}-${stamp}.dump.enc"
log "Backup de ${DB_NAME} (container ${container}) → ${object}"

# pg_dump em formato custom (já comprimido) → openssl AES-256 (senha em arquivo, nunca na
# linha de comando) → rclone rcat (stream, sem arquivo em disco).
docker exec "$container" pg_dump -U "$DB_SUPERUSER" -d "$DB_NAME" -Fc --no-owner \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass "file:${KEY_FILE}" \
  | docker run --rm -i -v "${RCLONE_CONF_DIR}:/config/rclone:ro" "$RCLONE_IMAGE" \
      rcat "$object"

# Confere que o objeto chegou e não está vazio.
size="$(docker run --rm -v "${RCLONE_CONF_DIR}:/config/rclone:ro" "$RCLONE_IMAGE" \
  size --json "$object" | sed -n 's/.*"bytes":\([0-9]*\).*/\1/p')"
[ "${size:-0}" -gt 0 ] || { log "ERRO: backup enviado está vazio"; exit 1; }
log "OK: ${size} bytes"

# Retenção: apaga backups mais velhos que RETENTION.
docker run --rm -v "${RCLONE_CONF_DIR}:/config/rclone:ro" "$RCLONE_IMAGE" \
  delete --min-age "$RETENTION" "$REMOTE"
log "Retenção aplicada (${RETENTION})."
