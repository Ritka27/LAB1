import { useState } from 'react'
import { isSessionExpired } from '../services/api'
import { getTaskSummary } from '../services/summary'
import type { SummaryPeriod, TaskSummary } from '../services/summary'

export type SummaryState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'success'; data: TaskSummary; period: SummaryPeriod }
  | { status: 'error'; message: string; sessionExpired: boolean }

// Хранит сводку текущего пользователя, пока открыто приложение.
export function useTaskSummary(userId: string | null) {
  const [stored, setStored] = useState<{ userId: string; state: SummaryState } | null>(null)

  const state: SummaryState =
    stored !== null && stored.userId === userId ? stored.state : { status: 'idle' }

  // Запрашивает сводку за период с токеном текущей сессии и сохраняет результат или ошибку.
  async function calculate(period: SummaryPeriod, accessToken: string) {
    if (userId === null) return
    const request = { userId, state: { status: 'pending' } as SummaryState }
    setStored(request)

    let next: SummaryState
    try {
      const data = await getTaskSummary(period, accessToken)
      next = { status: 'success', data, period }
    } catch (error: unknown) {
      next = {
        status: 'error',
        message: error instanceof Error ? error.message : 'Не удалось получить сводку.',
        sessionExpired: isSessionExpired(error),
      }
    }
    // ответ на устаревший запрос не заменяет более новый
    setStored((current) => (current === request ? { userId, state: next } : current))
  }

  return { state, calculate }
}
