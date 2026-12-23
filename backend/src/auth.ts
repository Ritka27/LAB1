import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errors.js'
import type { VerifyToken } from './supabase.js'

export type AuthContext = { token: string; userId: string }

// Достаёт проверенного пользователя, которого requireUser положил в res.locals.
export function getAuth(response: Response): AuthContext {
  return response.locals.auth as AuthContext
}

// Создаёт middleware: проверяет форму Bearer-заголовка и токен, кладёт user.id в res.locals.
export function createRequireUser(verifyToken: VerifyToken) {
  return async function requireUser(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    const header = request.get('authorization')
    if (!header?.startsWith('Bearer ')) {
      return next(new HttpError(401, 'UNAUTHORIZED', 'Требуется вход'))
    }
    const token = header.slice('Bearer '.length).trim()
    if (!token) return next(new HttpError(401, 'UNAUTHORIZED', 'Требуется вход'))

    let userId: string | null
    try {
      userId = await verifyToken(token)
    } catch (error) {
      // причину журналируем без токена
      console.error('Auth service error:', error instanceof Error ? error.message : '-')
      return next(new HttpError(500, 'INTERNAL_ERROR', 'Ошибка сервера'))
    }
    if (userId === null) {
      return next(new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна'))
    }
    response.locals.auth = { token, userId } satisfies AuthContext
    next()
  }
}
