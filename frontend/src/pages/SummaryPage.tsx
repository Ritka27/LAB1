import { AssignmentsStatus } from '../components/AssignmentsStatus'
import { useAssignmentsList } from '../hooks/useAssignmentsList'
import { summarySignature } from '../hooks/useTaskSummary'
import type { SummaryState } from '../hooks/useTaskSummary'
import { emptyAssignmentFilters } from '../services/assignments'
import type { Assignment } from '../types/assignment'

type SummaryPageProps = {
  userId: string | null
  summary: SummaryState
  onCalculate: (items: Assignment[]) => void
}

// Показывает кнопку расчёта и сводку по всем заданиям пользователя.
export function SummaryPage({ userId, summary, onCalculate }: SummaryPageProps) {
  const { assignments, load, retry } = useAssignmentsList(userId, emptyAssignmentFilters)
  const ready = load.status === 'success'
  const pending = summary.status === 'pending'
  const outdated =
    summary.status === 'success' &&
    ready &&
    summary.signature !== summarySignature(assignments)

  return (
    <section>
      <h1>Сводка по заданиям</h1>

      <AssignmentsStatus load={load} onRetry={retry} />
      {ready && <p>Заданий в расчёте: {assignments.length}</p>}

      <button
        type="button"
        className="button button-primary"
        onClick={() => onCalculate(assignments)}
        disabled={!ready || pending}
      >
        Рассчитать
      </button>

      {summary.status === 'idle' && <p>Сводка ещё не рассчитывалась.</p>}

      {pending && <p role="status">Рассчитываем…</p>}

      {summary.status === 'error' && (
        <p role="alert" className="form-error">{summary.message}</p>
      )}

      {summary.status === 'success' && (
        <>
          {outdated && (
            <p role="status" className="course-status">
              Устарело: записи изменились после расчёта. Нажмите «Рассчитать».
            </p>
          )}
          <dl className={outdated ? 'summary-list is-stale' : 'summary-list'}>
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
