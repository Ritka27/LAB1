# API (ЛР 8)

Базовый адрес локально: `http://localhost:3000`. Тело и ответы — JSON. API не получает токены, не читает Supabase и не хранит присланные данные.

CORS: браузеру разрешён один origin из `FRONTEND_ORIGIN` (по умолчанию `http://localhost:5173`), методы `GET`, `POST`, заголовок `Content-Type`. Это не авторизация.

## GET /api/health

Вход: нет.

Ответ `200`:

```json
{ "status": "ok" }
```

## POST /api/summary/:kind

Поддерживается только `kind = tasks`. Заголовок `Content-Type: application/json`.

Маршрут существует только в ЛР 8: в ЛР 9 он будет заменён серверной сводкой по БД.

Вход:

```json
{ "items": [{ "status": "todo", "dueDate": "2027-01-15" }] }
```

| Поле | Правило |
|---|---|
| тело | JSON-объект, не больше 100kb |
| `items` | массив, от 0 до 500 элементов |
| `items[].status` | `todo`, `in_progress` или `done` |
| `items[].dueDate` | `null` или существующая дата `YYYY-MM-DD`; поле обязательно |

Ответ `200` (пока дата из примера не прошла):

```json
{ "data": { "active": 1, "completed": 0, "overdue": 0 } }
```

- `active` — статус не `done`;
- `completed` — статус `done`;
- `overdue` — не `done` и `dueDate` раньше сегодняшней даты. Срок «сегодня» не просрочен.

«Сегодня» — дата сервера по UTC (`toISOString().slice(0, 10)`).

## Ошибки

Формат один для всех ошибок, без stack trace:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Проверьте поля элементов" } }
```

| Статус | `code` | Когда |
|---|---|---|
| 400 | `VALIDATION_ERROR` | тело не объект, неверный `items` или поля элементов, нет `Content-Type: application/json` |
| 400 | `INVALID_JSON` | JSON не разбирается |
| 400 | `BAD_REQUEST` | прочий некорректный запрос |
| 404 | `NOT_FOUND` | неизвестный маршрут или `kind` |
| 413 | `PAYLOAD_TOO_LARGE` | тело больше 100kb |
| 500 | `INTERNAL_ERROR` | непредвиденная ошибка; причина только в консоли сервера |

## Проверка запросами (Windows PowerShell 5.1)

Backend запущен. Автоматически то же самое проверяет `npm test` в `backend`.

```powershell
curl.exe -i http://localhost:3000/api/health
# 200
curl.exe -i -X POST http://localhost:3000/api/summary/tasks -H "Content-Type: application/json" -d '{\"items\":[{\"status\":\"todo\",\"dueDate\":\"2027-01-15\"}]}'
# 400 VALIDATION_ERROR
curl.exe -i -X POST http://localhost:3000/api/summary/tasks -H "Content-Type: application/json" -d '{\"items\":[{\"status\":\"new\"}]}'
# 400 INVALID_JSON
curl.exe -i -X POST http://localhost:3000/api/summary/tasks -H "Content-Type: application/json" -d '{bad'
# 404
curl.exe -i http://localhost:3000/api/unknown
```

В bash и PowerShell 7 обратные слэши перед кавычками не нужны.
