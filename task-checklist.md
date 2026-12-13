# ROMBO — рабочий чек-лист

## Текущий стек

- Production пока: Next.js 16.2.6 + Sanity + Vercel (`www.rombo.pro`).
- Новая версия: Next.js 16.5.1 + Payload 3.91 + PostgreSQL + Timeweb S3.
- Локальный staging: `http://127.0.0.1:3204` (Docker-контейнеры `rombo-app-local` и `rombo-postgres`).
- Админка сохраняется на `/studio`; REST API Payload — `/api/payload`.
- Telegram остаётся единственным согласованным внешним каналом для полных заявок.
- Яндекс.Метрика запускается после согласия, Вебвизор отключён.
- Шрифты Fraunces и Inter Tight находятся локально в `public/fonts` с OFL-лицензиями.

## Выполнено в новой версии

- Next.js и eslint-config-next обновлены до 16.5.1; production-уязвимости Next исправлены.
- Секрет вебхука удалён из документации. Его значение в старом production считается скомпрометированным и требует ротации.
- Исправлены `/projects`, внутренние ссылки, canonical `www`, ошибки React Hooks и доступность галереи.
- Форма: zod, лимиты тела/полей, телефон РФ, согласие, same-origin проверки, TTL rate-limit, таймаут Telegram, отсутствие ПДн в логах.
- Security headers, SRI и принудительный CSP проверены на публичных страницах и в админке.
- Созданы коллекции Projects, Posts, TeamMembers, Media и Users с правами доступа.
- Публичные страницы переведены на типизированный `lib/cms.ts` и Payload RichText.
- Sanity export: 10 проектов, 10 статей, 8 сотрудников, 154 файла (~672 МБ), SHA-256 записан в manifest.
- SQL initial-миграция создана и просмотрена: `migrations/20261213_032722_initial.ts`.
- Docker standalone, отдельный migrator, Caddy streaming, health endpoint и `.env.example` подготовлены.
- `/privacy` создан как черновик с пометкой «на утверждение».

## Перед staging

- [x] Initial-миграция применена к локальной Docker-БД с одобрения владельца.
- [x] Импорт завершён: 10 проектов, 10 статей, 8 сотрудников, 154 медиа; 131 связь галерей, отсутствующих файлов и расхождений размеров нет.
- [x] `/studio` проверен: первый администратор, выбор медиа, создание проекта, publish/unpublish, статья и сотрудник. Тестовые записи переведены в черновик.
- [x] Полная `npm run build` и production standalone на Node 24.22.3 прошли.
- [x] Проверены 360/768/1280 px, форма без реальной отправки, принудительный CSP и отсутствие Sanity/Google/Gravatar-запросов.
- [x] Backup/restore rehearsal выполнен в новую `rombo_restore`: 10/10/8/154 записи.
- [ ] Утвердить финальный текст `/privacy`: реквизиты оператора, сроки хранения, дата вступления.

## Перед production

- [ ] Ротировать старый `SANITY_REVALIDATE_SECRET` или отключить старый webhook после переезда.
- [ ] Получить read-only логи Vercel для подтверждения причины зависаний, если потребуется hotfix.
- [ ] Создать Timeweb ресурсы в РФ: сервер, PostgreSQL, публичный media bucket и приватный backup bucket.
- [ ] Настроить CORS media bucket для `https://www.rombo.pro`, ключи с минимальными правами, версионирование и backup.
- [ ] Отправить тестовую заявку в Telegram только с разрешения владельца.
- [ ] Переключить DNS после приёмки, сохранить откат, затем отдельно подтвердить отключение старых ресурсов.

## Команды

```bash
npm run lint
npm run typecheck
npm run build
npm audit --omit=dev
npm run payload -- migrate:create <name>
npm run payload -- migrate
npm run migrate:sanity
npm run migrate:sanity -- --export
MIGRATE_CONFIRM=yes npm run migrate:sanity -- --import
```

Секреты задаются только в `.env.local` или менеджере секретов сервера. Не добавлять их в Git, логи или чек-лист.
