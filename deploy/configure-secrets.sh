#!/usr/bin/env bash
set -euo pipefail

mode="${1:-all}"
case "$mode" in
  all|--s3-only|--telegram-only) ;;
  *)
    printf 'Использование: %s [--s3-only|--telegram-only]\n' "$0" >&2
    exit 1
    ;;
esac

env_file="${ENV_FILE:-/opt/rombo-staging/app/.env}"
if [[ ! -f "$env_file" ]]; then
  printf 'Файл окружения не найден: %s\n' "$env_file" >&2
  exit 1
fi

if [[ "$mode" != '--s3-only' ]]; then
  read -r -s -p 'Telegram Bot Token: ' telegram_token; printf '\n'
  read -r -s -p 'Telegram Chat ID: ' telegram_chat_id; printf '\n'
  if [[ ! "$telegram_token" =~ ^[0-9]+:[A-Za-z0-9_-]+$ ]]; then
    printf 'Некорректный формат Telegram Bot Token\n' >&2
    exit 1
  fi
  if [[ ! "$telegram_chat_id" =~ ^-?[0-9]+$ ]]; then
    printf 'Некорректный формат Telegram Chat ID\n' >&2
    exit 1
  fi
fi

if [[ "$mode" != '--telegram-only' ]]; then
  read -r -s -p 'S3 Access Key: ' s3_access_key; printf '\n'
  read -r -s -p 'S3 Secret Key: ' s3_secret_key; printf '\n'
  if [[ ! "$s3_access_key" =~ ^[A-Za-z0-9_-]+$ ]] || [[ -z "$s3_secret_key" ]]; then
    printf 'Проверьте S3 Access Key и Secret Key\n' >&2
    exit 1
  fi
fi

umask 077
set_value() {
  sed -i "/^$1=/d" "$env_file"
  printf '%s=%s\n' "$1" "$2" >> "$env_file"
}

if [[ "$mode" != '--s3-only' ]]; then
  set_value TELEGRAM_BOT_TOKEN "$telegram_token"
  set_value TELEGRAM_CHAT_ID "$telegram_chat_id"
  unset telegram_token telegram_chat_id
fi

if [[ "$mode" != '--telegram-only' ]]; then
  set_value S3_ACCESS_KEY_ID "$s3_access_key"
  set_value S3_SECRET_ACCESS_KEY "$s3_secret_key"
  set_value S3_BUCKET rombo
  set_value S3_ENDPOINT https://s3.twcstorage.ru
  set_value S3_REGION ru-1
  set_value S3_PUBLIC_URL https://s3.twcstorage.ru/rombo
  set_value S3_IMAGE_HOSTNAME s3.twcstorage.ru
  unset s3_access_key s3_secret_key
fi

chmod 600 "$env_file"
printf 'Настройки сохранены. Теперь можно продолжить настройку сервера.\n'
