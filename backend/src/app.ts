import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import {
  insertAssignment,
  loadAllAssignmentsForSummary,
  parseCreateAssignment,
} from './assignments.js'
import { createRequireUser, getAuth } from './auth.js'
import { parseDateRange } from './dateRange.js'
import { HttpError } from './errors.js'
import { calculateTaskSummary } from './summary.js'
import type { CreateUserClient, VerifyToken } from './supabase.js'

export type AppOptions = {
  frontendOrigin: string | string[] // точные origin без пути
  verifyToken: VerifyToken
  createUserClient: CreateUserClient
}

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

// Отправляет ошибку в едином формате { error: { code, message, fields? } } без stack trace.
export function handleError(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
) {
  const { status, code, message, fields } = toHttpError(error)
  if (status === 500 && !(error instanceof HttpError)) console.error(error)
  response.status(status).json({ error: { code, message, ...(fields && { fields }) } })
}

// Создаёт приложение Express с CORS, JSON, защищёнными маршрутами и обработчиками ошибок.
export function createApp(options: AppOptions) {
  const app = express()
  const requireUser = createRequireUser(options.verifyToken)

  app.use(
    cors({
      origin: options.frontendOrigin,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    }),
  )
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
  })

  // Создание задания: проверка входа, затем вставка клиентом этого запроса.
  app.post('/api/tasks', requireUser, async (request, response) => {
    const input = parseCreateAssignment(request.body)
    const { token, userId } = getAuth(response)
    const supabase = options.createUserClient(token)
    const data = await insertAssignment(supabase, userId, input)
    response.status(201).json({ data })
  })

  // Личная сводка за период: строки читаются на сервере, расчёт той же функцией.
  app.get('/api/summary', requireUser, async (request, response) => {
    const range = parseDateRange(request.query)
    const { token } = getAuth(response)
    const supabase = options.createUserClient(token)
    const items = await loadAllAssignmentsForSummary(supabase, range)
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
