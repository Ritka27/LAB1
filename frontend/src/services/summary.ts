import type { Assignment } from '../types/assignment'

export type TaskSummary = {
  active: number
  completed: number
  overdue: number
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
const unavailableMessage =
  'API сводки недоступен. Задания через Supabase продолжают работать.'

// Отправляет на backend только status и dueDate заданий и возвращает сводку.
export async function getTaskSummary(items: Assignment[]): Promise<TaskSummary> {
  if (!apiBaseUrl) {
    throw new Error('Не задана переменная VITE_API_BASE_URL в .env.local')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/summary/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(({ status, deadline }) => ({ status, dueDate: deadline })),
      }),
    })
  } catch {
    throw new Error(unavailableMessage)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `Ошибка API: ${response.status}`)
  }
  if (!payload?.data) {
    throw new Error('API вернул неожиданный ответ. Проверьте VITE_API_BASE_URL.')
  }
  return payload.data as TaskSummary
}
