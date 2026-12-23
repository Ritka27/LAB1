# API (ЛР 9, production-настройки ЛР 10)

Базовый адрес локально: `http://localhost:3000`; в production — публичный HTTPS-адрес web service (во frontend это `VITE_API_BASE_URL` без `/api`). Тело и ответы — JSON.

Backend проверяет пользователя через Supabase Auth и читает/пишет данные клиентом Supabase **с JWT этого пользователя** (publishable key + токен, RLS действует). Secret key и `service_role` не используются. Временный `POST /api/summary/:kind` из ЛР 8 **удалён** (теперь 404).

CORS: точные origin из обязательной переменной `FRONTEND_ORIGIN` (без пути и `/` в конце, несколько — через запятую), методы `GET`, `POST`, `PATCH`, `DELETE`, `OPTIONS`, заголовки `Authorization`, `Content-Type`. Это не авторизация.

## Авторизация

Защищённые маршруты требуют заголовок `Authorization: Bearer <access_token>`, где токен — `access_token` текущей сессии Supabase. Сервер вызывает `auth.getUser(token)` и берёт `user.id` из ответа Supabase, payload токена сам не читает. Нет заголовка, не `Bearer`, пустой или недействительный токен — `401 UNAUTHORIZED` (причины клиенту не различаются). Если сам Supabase Auth недоступен, ответ `500`, а не 401.

## GET /api/health

Публичный. Ответ `200`: `{ "status": "ok" }`.

## POST /api/tasks

Создаёт задание текущего пользователя (таблица `assignments`). Нужен Bearer-токен. Ответ `201`.

Вход (все поля обязательны, неизвестные поля не принимаются):

| Поле | Правило (после `trim`) |
|---|---|
| `title` | строка, 3–100 символов |
| `description` | строка, 10–2000 символов |
| `course` | id курса из справочника `courses` (до 100 символов) |
| `deadline` | существующая дата `YYYY-MM-DD` |
| `status` | `todo`, `in_progress`, `done` |
| `difficulty` | `easy`, `medium`, `hard` |

`owner_id`, `id`, `created_at` во входе **не принимаются**: ответ `400` с `fields`. Владелец — `user.id` из `getUser`; RLS (`WITH CHECK`) подтверждает совпадение. Курса нет в справочнике (FK) — `400 COURSE_NOT_FOUND`.

Ответ `201`:

```json
{ "data": { "id": "uuid", "course_id": "web", "title": "…", "description": "…",
  "deadline": "2027-01-15", "status": "todo", "difficulty": "medium",
  "created_at": "2026-12-23T10:00:00+00:00", "courses": { "id": "web", "name": "…" } } }
```

## GET /api/summary?from=YYYY-MM-DD&to=YYYY-MM-DD

Личная сводка. Нужен Bearer-токен. Сервер сам читает `status` и `deadline` заданий пользователя с `from <= deadline <= to` (границы включены) и считает ту же функцией `calculateTaskSummary`, что и в ЛР 8. Из браузера строки и готовые числа не принимаются, `userId` в query не читается: строки отбирает RLS.

Строки читаются страницами по 500 (`range`, сортировка по `id`); цикл заканчивается на неполной странице, поэтому учитывается весь период.

| Параметр | Правило |
|---|---|
| `from`, `to` | обязательны, существующие даты `YYYY-MM-DD` |
| порядок | `from` не позже `to` |
| длина | `to − from` не больше 730 дней |

Ответ `200`:

```json
{ "data": { "active": 1, "completed": 0, "overdue": 0 } }
```

- `active` — статус не `done`; `completed` — статус `done`;
- `overdue` — не `done` и `deadline` раньше сегодняшней даты сервера (UTC). Срок «сегодня» не просрочен.

## Ошибки

Единый формат, без stack trace и без токенов; `fields` — только для ошибок полей:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Проверьте поля",
  "fields": { "title": "Название: от 3 до 100 символов" } } }
```

| Статус | `code` | Когда |
|---|---|---|
| 400 | `VALIDATION_ERROR` | неверные поля тела или параметры периода; CHECK базы |
| 400 | `COURSE_NOT_FOUND` | курс не найден в справочнике (FK `23503`) |
| 400 | `INVALID_JSON` | JSON не разбирается |
| 400 | `BAD_REQUEST` | прочий некорректный запрос |
| 401 | `UNAUTHORIZED` | нет, неверный или просроченный токен |
| 404 | `NOT_FOUND` | неизвестный маршрут (в том числе удалённый `POST /api/summary/:kind`) |
| 413 | `PAYLOAD_TOO_LARGE` | тело больше 100kb |
| 500 | `INTERNAL_ERROR` | непредвиденная ошибка, недоступность Supabase; подробности только в журнале сервера |

**409 не используется.** В `assignments` нет UNIQUE-ограничения (уникален только `courses.name`, а справочник из браузера не изменяется), поэтому конфликта уникальности в этой теме не бывает. Код 409 не придуман искусственно.

## Проверка запросами (bash; в PowerShell используйте `curl.exe` и экранируйте кавычки)

Backend запущен с переменными окружения. Автоматически основные случаи проверяет `npm test`.

```bash
curl -i http://localhost:3000/api/health                                   # 200
curl -i http://localhost:3000/api/summary?from=2026-01-01\&to=2026-12-31   # 401
curl -i -X POST http://localhost:3000/api/tasks -H "Content-Type: application/json" -d '{}'  # 401
curl -i -H "Authorization: Bearer abc" http://localhost:3000/api/summary?from=2026-01-01\&to=2026-12-31  # 401
curl -i -X POST http://localhost:3000/api/summary/tasks -H "Content-Type: application/json" -d '{"items":[]}'  # 404
```

Запросы с настоящим токеном выполняйте через интерфейс (вкладка Network) или подставляйте токен в текущем сеансе терминала, не записывая его в файлы и историю.
