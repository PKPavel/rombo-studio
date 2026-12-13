#!/usr/bin/env sh
set -eu

: "${BACKUP_BUCKET:?Set BACKUP_BUCKET}"
: "${S3_ACCESS_KEY_ID:?Set S3_ACCESS_KEY_ID}"
: "${S3_SECRET_ACCESS_KEY:?Set S3_SECRET_ACCESS_KEY}"
: "${S3_ENDPOINT:=https://s3.twcstorage.ru}"
: "${S3_REGION:=ru-1}"

export AWS_ACCESS_KEY_ID="$S3_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$S3_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION="$S3_REGION"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
docker compose exec -T db pg_dump -U rombo -d rombo --format=custom --no-owner --no-acl \
  | gzip \
  | aws --endpoint-url "$S3_ENDPOINT" s3 cp - "s3://${BACKUP_BUCKET}/rombo/${timestamp}.dump.gz"

printf 'Uploaded PostgreSQL backup %s\n' "$timestamp"
