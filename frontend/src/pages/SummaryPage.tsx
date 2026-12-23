import { useState } from 'react'
import { SessionExpired } from '../components/SessionExpired'
import type { SummaryState } from '../hooks/useTaskSummary'
import type { SummaryPeriod } from '../services/summary'

type SummaryPageProps = {
  accessToken: string
  summary: SummaryState
  onCalculate: (period: SummaryPeriod, accessToken: string) => void
}

// Форматирует дату по локальному календарю как YYYY-MM-DD.
function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// Период по умолчанию: год назад и год вперёд от сегодняшнего дня.
function defaultPeriod(): SummaryPeriod {
  const from = new Date()
  from.setFullYear(from.getFullYear() - 1)
  const to = new Date()
  to.setFullYear(to.getFullYear() + 1)
  return { from: toDateInput(from), to: toDateInput(to) }
}

// Показывает выбор периода и сводку, которую считает сервер по заданиям пользователя.
export function SummaryPage({ accessToken, summary, onCalculate }: SummaryPageProps) {
  const [period, setPeriod] = useState<SummaryPeriod>(defaultPeriod)
  const pending = summary.status === 'pending'
  const periodValid = period.from !== '' && period.to !== '' && period.from <= period.to

  return (
    <section>
      <h1>Сводка по заданиям</h1>
      <p>Берутся задания, у которых дедлайн входит в выбранный период (границы включены).</p>

      <label htmlFor="summary-from">С</label>
      <input
        id="summary-from"
        type="date"
        value={period.from}
        onChange={(e) => setPeriod({ ...period, from: e.target.value })}
      />
      <label htmlFor="summary-to">По</label>
      <input
        id="summary-to"
        type="date"
        value={period.to}
        onChange={(e) => setPeriod({ ...period, to: e.target.value })}
      />
      {!periodValid && (
        <p role="alert" className="form-error">Укажите обе даты: начало не позже конца.</p>
      )}

      <button
        type="button"
        className="button button-primary"
        onClick={() => onCalculate(period, accessToken)}
        disabled={!periodValid || pending}
      >
        Рассчитать
      </button>

      {summary.status === 'idle' && <p>Сводка ещё не рассчитывалась.</p>}

      {pending && <p role="status">Рассчитываем…</p>}

      {summary.status === 'error' &&
        (summary.sessionExpired ? (
          <SessionExpired message={summary.message} />
        ) : (
          <p role="alert" className="form-error">{summary.message}</p>
        ))}

      {summary.status === 'success' && (
        <>
          <p>Период: {summary.period.from} — {summary.period.to}</p>
          <dl className="summary-list">
            <div>
              <dt>Активные</dt>
              <dd>{summary.data.active}</dd>
            </div>
            <div>
              <dt>Завершённые</dt>
              <dd>{summary.data.completed}</dd>
            </div>
            <div>
              <dt>Просроченные</dt>
              <dd>{summary.data.overdue}</dd>
            </div>
          </dl>
        </>
      )}
    </section>
  )
}
