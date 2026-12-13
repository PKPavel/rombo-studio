#!/usr/bin/env bash
set -euo pipefail

project_dir="${PROJECT_DIR:-/opt/rombo-staging/app}"
backup_dir="${BACKUP_DIR:-/opt/rombo-staging/backups}"
media_dir="${MEDIA_DIR:-/opt/rombo-staging/media}"
retention_days="${RETENTION_DAYS:-30}"

if [[ ! "$retention_days" =~ ^[1-9][0-9]*$ ]]; then
  printf 'RETENTION_DAYS must be a positive integer\n' >&2
  exit 1
fi

if [[ ! -d "$media_dir" ]]; then
  printf 'Media directory is missing\n' >&2
  exit 1
fi

umask 077
install -d -m 700 "$backup_dir"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
db_partial="$backup_dir/.$timestamp.dump.gz.partial"
media_partial="$backup_dir/.$timestamp-media.tar.gz.partial"
db_backup="$backup_dir/$timestamp.dump.gz"
media_backup="$backup_dir/$timestamp-media.tar.gz"
trap 'rm -f -- "$db_partial" "$media_partial"' EXIT

cd "$project_dir"
docker compose run --rm --no-deps -T -e MIGRATE_CONFIRM=yes --entrypoint node migrate scripts/download-media-from-s3.mjs
docker compose exec -T db pg_dump -U rombo -d rombo --format=custom --no-owner --no-acl | gzip > "$db_partial"
tar -C "$(dirname "$media_dir")" -czf "$media_partial" "$(basename "$media_dir")"
gzip -t "$db_partial"
gzip -t "$media_partial"
mv "$db_partial" "$db_backup"
mv "$media_partial" "$media_backup"

find "$backup_dir" -maxdepth 1 -type f \( -name '*.dump.gz' -o -name '*-media.tar.gz' \) -mmin "+$((retention_days * 1440))" -delete

printf 'Backup %s created\n' "$timestamp"
trap - EXIT
