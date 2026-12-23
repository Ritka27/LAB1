import { useState } from 'react'
import { getTaskSummary } from '../services/summary'
import type { TaskSummary } from '../services/summary'
import type { Assignment } from '../types/assignment'

export type SummaryState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'success'; data: TaskSummary; signature: string }
  | { status: 'error'; message: string }

// Строит отпечаток списка, который меняется при добавлении, удалении, смене статуса или срока.
export function summarySignature(items: Assignment[]): string {
  return items
    .map(({ id, status, deadline }) => `${id}:${status}:${deadline}`)
    .sort()
    .join('|')
}

// Хранит расчёт сводки текущего пользователя, пока открыто приложение.
export function useTaskSummary(userId: string | null) {
  const [stored, setStored] = useState<{ userId: string; state: SummaryState } | null>(null)

  const state: SummaryState =
    stored !== null && stored.userId === userId ? stored.state : { status: 'idle' }

  // Запрашивает сводку по переданному списку и сохраняет результат или ошибку.
  async function calculate(items: Assignment[]) {
    if (userId === null) return
    const request = { userId, state: { status: 'pending' } as SummaryState }
    setStored(request)

    let next: SummaryState
    try {
      const data = await getTaskSummary(items)
      next = { status: 'success', data, signature: summarySignature(items) }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Не удалось рассчитать сводку.'
      next = { status: 'error', message }
    }
    // ответ на устаревший запрос не заменяет более новый
    setStored((current) => (current === request ? { userId, state: next } : current))
  }

  return { state, calculate }
}
