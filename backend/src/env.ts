// Чтение и проверка переменных окружения при старте.

export type Config = {
  supabaseUrl: string
  publishableKey: string
  frontendOrigin: string
  port: number
}

// Возвращает непустую переменную окружения или останавливает запуск.
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Не задана переменная окружения ${name}`)
  return value
}

// Проверяет, что ключ не похож на secret key или service_role (они обходят RLS).
export function assertPublishableKey(key: string): void {
  if (key.startsWith('sb_secret_')) {
    throw new Error('SUPABASE_PUBLISHABLE_KEY: secret key использовать нельзя')
  }
  const payload = key.split('.')[1]
  if (!payload) return
  try {
    const { role } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (role === 'service_role') {
      throw new Error('SUPABASE_PUBLISHABLE_KEY: service_role использовать нельзя')
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('SUPABASE_')) throw error
  }
}

// Собирает настройки сервера из process.env.
export function readConfig(): Config {
  const supabaseUrl = requireEnv('SUPABASE_URL')
  const publishableKey = requireEnv('SUPABASE_PUBLISHABLE_KEY')
  assertPublishableKey(publishableKey)

  const port = Number(process.env.PORT ?? '3000')
  if (!Number.isInteger(port) || port < 1) {
    throw new Error('PORT должен быть положительным целым числом')
  }
  return {
    supabaseUrl,
    publishableKey,
    frontendOrigin: process.env.FRONTEND_ORIGIN?.trim() || 'http://localhost:5173',
    port,
  }
}
