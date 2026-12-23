import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { calculateTaskSummary } from './summary.js'
import { HttpError, parseSummaryBody } from './validation.js'

// Превращает любую ошибку в безопасную ошибку с HTTP-статусом.
function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error

  const { type, status } = (error ?? {}) as { type?: unknown; status?: unknown }
  if (type === 'entity.parse.failed') {
    return new HttpError(400, 'INVALID_JSON', 'Некорректный JSON')
  }
  if (type === 'entity.too.large') {
    return new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Тело запроса больше 100kb')
  }
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return new HttpError(400, 'BAD_REQUEST', 'Некорректный запрос')
  }
  return new HttpError(500, 'INTERNAL_ERROR', 'Ошибка сервера')
}

// Отправляет ошибку в едином формате { error: { code, message } } без stack trace.
export function handleError(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
) {
  const { status, code, message } = toHttpError(error)
  if (status === 500) console.error(error)
  response.status(status).json({ error: { code, message } })
}

// Создаёт приложение Express с CORS, разбором JSON, маршрутами и обработчиками ошибок.
export function createApp(frontendOrigin: string) {
  const app = express()

  app.use(
    cors({
      origin: frontendOrigin,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    }),
  )
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
  })

  app.post('/api/summary/:kind', (request, response) => {
    if (request.params.kind !== 'tasks') {
      throw new HttpError(404, 'NOT_FOUND', 'Вид сводки не найден')
    }
    const items = parseSummaryBody(request.body)
    const today = new Date().toISOString().slice(0, 10)
    response.status(200).json({ data: calculateTaskSummary(items, today) })
  })

  app.use((_request, response) => {
    response
      .status(404)
      .json({ error: { code: 'NOT_FOUND', message: 'Маршрут не найден' } })
  })
  app.use(handleError)

  return app
}
