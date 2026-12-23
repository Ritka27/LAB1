# Публикация (ЛР 10)

Три отдельных origin: frontend (static site), Node API (web service), Supabase. Значения секретов и пароли в этот файл не записываются.

## Публичные адреса

Заполняются после публикации.

| Что | URL |
|---|---|
| Репозиторий | |
| Frontend | |
| API health (`/api/health`) | |
| Supabase-проект (Dashboard, только имя) | |
| Commit или tag ЛР 10 | |

## Рабочие папки и команды

| Сервис | Тип | Root directory | Build | Start / публикация |
|---|---|---|---|---|
| Node API | web service (постоянный процесс) | `backend` | `npm ci && npm run build` | `npm start` (это `node dist/index.js`, `tsx` не нужен) |
| React | static site | `frontend` | `npm ci && npm run build` | Publish directory: `dist` |

Версия Node: 22 (`.node-version`, `engines` в обоих `package.json`). Health-check платформы: `/api/health`, ответ `{"status":"ok"}`, без env и версий.

Локальная контрольная сборка перед публикацией:

```bash
cd backend  && npm ci && npm run typecheck && npm test && npm run build
cd ../frontend && npm ci && npm run build && npm run preview   # preview только для проверки dist
```

## Переменные окружения (только имена)

Backend, читаются при запуске процесса (настройки web service):

| Имя | Обязательна | Откуда значение |
|---|---|---|
| `SUPABASE_URL` | да | Supabase → Project Settings → API (Project URL) |
| `SUPABASE_PUBLISHABLE_KEY` | да | Supabase → Project Settings → API Keys, **publishable** key |
| `FRONTEND_ORIGIN` | да | публичный адрес frontend: `https://…` без пути и без `/` в конце; для localhost можно через запятую |
| `PORT` | задаёт платформа | локально по умолчанию 3000 |
| `HOST` | нет | по умолчанию `0.0.0.0` |

Frontend, подставляются в клиентский код при сборке (настройки static site, после изменения нужен redeploy):

| Имя | Откуда значение |
|---|---|
| `VITE_SUPABASE_URL` | тот же Project URL, что в backend |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | та же publishable key |
| `VITE_API_BASE_URL` | публичный HTTPS-адрес backend без `/api` и без `/` в конце |

Secret key и `service_role` в приложении не используются; backend отказывается стартовать с таким ключом. Файлы `.env`, `.env.local` в Git не входят.

## SPA fallback

Для маршрутов вроде `/assignments/123` хостинг должен вернуть `/index.html`, иначе обновление страницы даёт 404 хостинга. Правило: `/*` → `/index.html`, код 200 (rewrite, не redirect).

- Netlify, Cloudflare Pages: файл `frontend/public/_redirects` (`/*  /index.html  200`) попадает в `dist` при сборке.
- Render (Static Site): файл `_redirects` **не читается**; в настройках сайта → Redirects/Rewrites добавить правило Rewrite, Source `/*`, Destination `/index.html`.
- Vercel и другие: аналогичное правило в настройках или своём файле конфигурации хостинга.

Проверка: открыть внутренний адрес в новой вкладке и нажать F5.

## Supabase

Миграции и справочник применять в SQL Editor по порядку, каждый файл целиком:

1. `supabase/migrations/202611062351_initial_schema.sql` (ЛР 5: таблицы, CHECK, RLS-включение)
2. `supabase/seed.sql` (публичный справочник курсов; повторный запуск безопасен)
3. `supabase/migrations/202611062359_assignments_owner_policies.sql` (ЛР 6: владелец и политики)
4. `supabase/migrations/202612020001_assignments_course_fk_indexes.sql` (ЛР 7: внешний ключ и индексы)

Миграций ЛР 8–9 нет: новый код использует прежнюю схему. Отдельный production-проект необязателен; если используется уже настроенный проект, сравнить политики и ограничения в Dashboard с этими файлами. Личные демонстрационные записи не импортировать, пользователей в `auth.users` вручную не вставлять.

Authentication → URL Configuration:

- Site URL: публичный адрес frontend (`https://…`).
- Redirect URLs: `https://<frontend-host>/**` (по возможности точные адреса) и `http://localhost:5173/**` для разработки.

Если включено подтверждение email, проверить регистрацию **новой** учётной записи: ссылка из письма должна вести на публичный адрес, а не на localhost. Подтверждение не отключать ради обхода неверного redirect.

## Известные ограничения

- На бесплатных тарифах web service может «засыпать»; первый запрос после простоя медленный, возможен таймаут сводки или создания. Проверить условия выбранной платформы.
- CORS допускает только точные origin из `FRONTEND_ORIGIN`; preview-адреса хостинга с другим доменом работать не будут, пока их не добавить через запятую.
- Если Node API недоступен, создание задания и сводка не работают; просмотр, правка и удаление идут напрямую в Supabase и продолжают работать.
- Сводка за период не длиннее 730 дней; «сегодня» для просроченных — дата сервера по UTC.
- Описание задания ограничено 2000 символами на уровне API; в базе верхней границы нет.
- Размер JS-бандла чуть больше 500 kB (предупреждение Vite); на работу не влияет.
- Публичный frontend, API и сценарий в чистом сеансе на момент написания **не проверены** (см. `TODO-DEPLOY.md`, `docs/progress.md`).
