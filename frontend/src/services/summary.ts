import { apiFetch } from './api'

export type TaskSummary = {
  active: number
  completed: number
  overdue: number
}

export type SummaryPeriod = { from: string; to: string }

// Запрашивает у Node личную сводку за период; расчёт и чтение строк выполняет сервер.
export function getTaskSummary(
  period: SummaryPeriod,
  accessToken: string,
): Promise<TaskSummary> {
  const query = new URLSearchParams({ from: period.from, to: period.to })
  return apiFetch<TaskSummary>(`/api/summary?${query}`, accessToken)
}
