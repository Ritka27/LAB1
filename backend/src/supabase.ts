import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

export type SupabaseSettings = { supabaseUrl: string; publishableKey: string }

// Проверяет JWT через Supabase Auth: возвращает user.id или null, если токен недействителен.
export type VerifyToken = (token: string) => Promise<string | null>

// Создаёт клиент данных для одного запроса: JWT пользователя, без сохранения сессии.
export type CreateUserClient = (token: string) => SupabaseClient

const noSession = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
} as const

// Создаёт проверку токена через getUser (сетевой запрос к Supabase Auth).
export function createTokenVerifier(settings: SupabaseSettings): VerifyToken {
  const authClient = createClient(settings.supabaseUrl, settings.publishableKey, {
    auth: noSession,
  })
  return async (token) => {
    const { data, error } = await authClient.auth.getUser(token)
    if (data.user && !error) return data.user.id
    // сбой сети или сервиса Auth — не «сессия истекла», пусть будет 500
    if (error && (isAuthRetryableFetchError(error) || (error.status ?? 0) >= 500)) {
      throw error
    }
    return null
  }
}

// Создаёт фабрику клиентов запроса: новый клиент на каждый вызов, токен не хранится.
export function createUserClientFactory(settings: SupabaseSettings): CreateUserClient {
  return (token) =>
    createClient(settings.supabaseUrl, settings.publishableKey, {
      accessToken: async () => token,
    })
}
