import { validationError } from './errors.js'
import { isCalendarDate } from './assignments.js'

export type DateRange = { from: string; to: string }

// Наибольшая разница между to и from в днях (период не длиннее ~2 лет).
export const maxRangeDays = 730

// Проверяет query from и to: даты YYYY-MM-DD, from <= to, ограниченная длина периода.
export function parseDateRange(query: Record<string, unknown>): DateRange {
  const { from, to } = query
  const fields: Record<string, string> = {}
  if (typeof from !== 'string' || !isCalendarDate(from)) {
    fields.from = 'Дата начала: YYYY-MM-DD'
  }
  if (typeof to !== 'string' || !isCalendarDate(to)) {
    fields.to = 'Дата конца: YYYY-MM-DD'
  }
  if (Object.keys(fields).length > 0) {
    throw validationError('Проверьте границы периода', fields)
  }

  const start = from as string
  const end = to as string
  if (start > end) {
    throw validationError('Начало периода позже конца', { from: 'from не может быть позже to' })
  }
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000
  if (days > maxRangeDays) {
    throw validationError(`Период длиннее ${maxRangeDays} дней`, {
      to: `Период не длиннее ${maxRangeDays} дней`,
    })
  }
  return { from: start, to: end }
}
