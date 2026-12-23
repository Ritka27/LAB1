const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

export const sessionExpiredMessage = 'Сессия истекла. Войдите снова.'
const unavailableMessage =
  'API недоступен. Просмотр и изменение заданий через Supabase продолжают работать.'

// Ошибка ответа Node API: HTTP-статус, код и необязательные ошибки полей.
export class ApiError extends Error {
  status: number
  code: string
  fields?: Record<string, string>

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    fields?: Record<string, string>,
  ) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// Проверяет, что ошибка означает истёкшую или недействительную сессию.
export function isSessionExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

// Запрос к защищённому Node API с Bearer-токеном текущей Session. Возвращает поле data.
export async function apiFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  if (!apiBaseUrl) {
    throw new Error('Не задана переменная VITE_API_BASE_URL')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, unavailableMessage, 'NETWORK_ERROR')
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401) {
      throw new ApiError(401, sessionExpiredMessage, 'UNAUTHORIZED')
    }
    throw new ApiError(
      response.status,
      payload?.error?.message ?? `Ошибка API: ${response.status}`,
      payload?.error?.code,
      payload?.error?.fields,
    )
  }
  if (!payload || payload.data === undefined) {
    throw new ApiError(response.status, 'API вернул неожиданный ответ. Проверьте VITE_API_BASE_URL.')
  }
  return payload.data as T
}
