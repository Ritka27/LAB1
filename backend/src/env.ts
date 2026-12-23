// Чтение и проверка переменных окружения при старте.

export type Env = Record<string, string | undefined>

export type Config = {
  supabaseUrl: string
  publishableKey: string
  frontendOrigins: string[]
  host: string
  port: number
}

// Возвращает непустую переменную окружения или останавливает запуск.
export function requireEnv(name: string, env: Env = process.env): string {
  const value = env[name]?.trim()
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

// Разбирает FRONTEND_ORIGIN: один или несколько origin через запятую, каждый без пути и без `/` в конце.
export function parseOrigins(value: string): string[] {
  const origins = value.split(',').map((item) => item.trim()).filter(Boolean)
  if (origins.length === 0) throw new Error('FRONTEND_ORIGIN пуст')
  for (const origin of origins) {
    let normalized: string | null = null
    try {
      normalized = new URL(origin).origin
    } catch {
      // нормализовать нечего: ниже будет ошибка
    }
    if (normalized !== origin || origin === '*') {
      throw new Error(
        `FRONTEND_ORIGIN: «${origin}» — нужен origin вида https://host без пути и без «/» в конце`,
      )
    }
  }
  return origins
}

// Собирает настройки сервера из переменных окружения.
export function readConfig(env: Env = process.env): Config {
  const supabaseUrl = requireEnv('SUPABASE_URL', env)
  const publishableKey = requireEnv('SUPABASE_PUBLISHABLE_KEY', env)
  assertPublishableKey(publishableKey)
  const frontendOrigins = parseOrigins(requireEnv('FRONTEND_ORIGIN', env))

  const port = Number(env.PORT?.trim() || '3000')
  if (!Number.isInteger(port) || port < 1) {
    throw new Error('PORT должен быть положительным целым числом')
  }
  return {
    supabaseUrl,
    publishableKey,
    frontendOrigins,
    host: env.HOST?.trim() || '0.0.0.0',
    port,
  }
}
