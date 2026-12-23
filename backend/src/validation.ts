import type { SummaryTask } from './summary.js'

export const maxItems = 500

// Ошибка с HTTP-статусом и кодом, текст которой можно показать клиенту.
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

// Проверяет, что строка является существующей календарной датой YYYY-MM-DD.
function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// Проверяет, что значение является задачей с допустимыми status и dueDate.
function isSummaryTask(value: unknown): value is SummaryTask {
  if (!value || typeof value !== 'object') return false
  const { status, dueDate } = value as { status?: unknown; dueDate?: unknown }
  const statusValid =
    status === 'todo' || status === 'in_progress' || status === 'done'
  const dueDateValid =
    dueDate === null || (typeof dueDate === 'string' && isCalendarDate(dueDate))
  return statusValid && dueDateValid
}

// Проверяет тело запроса и возвращает список задач или бросает ошибку 400.
export function parseSummaryBody(value: unknown): SummaryTask[] {
  if (!value || typeof value !== 'object') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Ожидается JSON-объект')
  }
  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items) || items.length > maxItems) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      `items должен быть массивом до ${maxItems} элементов`,
    )
  }
  if (!items.every(isSummaryTask)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Проверьте поля элементов')
  }
  return items
}
