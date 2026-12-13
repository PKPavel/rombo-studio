# ROMBO — сайт студии дизайна интерьеров

Лендинг, проекты и блог ROMBO (Санкт-Петербург). Next.js 16 + Payload CMS + PostgreSQL. Заявки отправляются в Telegram; публикация контента выполняется через `/studio`.

## Стек

- Next.js 16 (App Router), React 19, TypeScript strict
- Payload CMS 3.91 с админкой на `/studio` и REST API на `/api/payload`
- PostgreSQL с явными миграциями (`push: false`)
- Timeweb S3 для медиа в production, локальная папка `media/` в разработке
- Caddy + Docker standalone для production на Timeweb Cloud в РФ
- Яндекс.Метрика только после согласия, Вебвизор отключён

## Требования

- Node.js 24.22.3+
- npm
- Docker для PostgreSQL и production-проверки

## Переменные окружения

Скопируйте `.env.example` в `.env.local` и заполните значения. Секреты не коммитятся.

Обязательные в production: `PAYLOAD_SECRET`, `DATABASE_URL`, `POSTGRES_PASSWORD`, `NEXT_PUBLIC_SITE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` и настройки S3.

## Локальный запуск

```bash
npm ci
npm run dev
```

Для работы CMS нужен PostgreSQL. Можно использовать Docker Compose:

```bash
docker compose up -d db
docker compose run --rm migrate
npm run dev
```

Откройте `http://localhost:3000`. При первом входе в `/studio` создайте администратора.

## Миграция из Sanity

Сухая проверка публичного dataset:

```bash
npm run migrate:sanity
```

Экспорт документов и оригиналов с SHA-256 в gitignored `migration/`:

```bash
npm run migrate:sanity -- --export
```

После просмотра SQL в `migrations/`, резервной копии и применения миграции:

```bash
MIGRATE_CONFIRM=yes npm run migrate:sanity -- --import
```

Повторный импорт не должен создавать дубликаты: используются slug и `legacyId`.

## Проверки

```bash
npm run lint
npm run typecheck
npm run build
npm audit --omit=dev
```

Дополнительные команды:

```bash
npm run payload -- generate:types
npm run payload -- generate:importmap
npm run payload -- migrate:create <name>
npm run payload -- migrate
npm run build:docker
```

`build:docker` выполняет compile-этап без обращения к БД. Полная `npm run build` проверяется с доступной staging-БД.

## Production

`Dockerfile` содержит target `migrator` для миграций и `runner` для standalone-приложения. `docker-compose.yml` поднимает PostgreSQL, миграцию, приложение и Caddy. Секреты передаются только через окружение сервера.

Перед переключением DNS необходимо: применить миграцию на staging, импортировать контент, проверить страницы и CMS, отправить тестовую заявку с разрешения владельца, проверить backup/restore и внешние сетевые запросы.

Для переноса существующих медиа в публичный бакет `rombo` используются отдельные S3-ключи с доступом «Чтение и запись» только к этому бакету. Скрипт `deploy/configure-secrets.sh` принимает Telegram и S3-ключи со скрытым вводом и не выводит их в журнал. Флаги `--s3-only` и `--telegram-only` позволяют настраивать сервисы независимо. Затем выполняется проверяемая загрузка с SHA-256:

```bash
bash deploy/configure-secrets.sh --s3-only
MIGRATE_CONFIRM=yes docker compose run --rm --no-deps --entrypoint node migrate scripts/upload-media-to-s3.mjs
docker compose up -d app
```

## Резервные копии

`scripts/backup.sh` ежедневно синхронизирует новые файлы из S3 и сохраняет PostgreSQL и медиа в `/opt/rombo-staging/backups` с правами доступа только для root. Срок хранения — 30 дней; путь и срок можно изменить через переменные из `deploy/rombo-backup.service`.

На сервере устанавливаются `deploy/rombo-backup.service` и `deploy/rombo-backup.timer`. Таймер запускается каждый день в 03:17 по Москве:

```bash
sudo systemctl enable --now rombo-backup.timer
sudo systemctl start rombo-backup.service
sudo systemctl status rombo-backup.service
```

Перед отключением старой инфраструктуры нужно восстановить созданную копию в пустую БД и проверить архив медиа.
