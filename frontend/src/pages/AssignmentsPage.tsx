import { useState } from 'react'
import { Link } from 'react-router'
import { AssignmentCard } from '../components/AssignmentCard'
import { AssignmentFiltersForm } from '../components/AssignmentFiltersForm'
import { AssignmentsStatus } from '../components/AssignmentsStatus'
import { useAssignmentsList } from '../hooks/useAssignmentsList'
import { emptyAssignmentFilters } from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'

type AssignmentsPageProps = {
  userId: string | null
}

// Страница списка: хранит применённые фильтры и показывает четыре состояния.
export function AssignmentsPage({ userId }: AssignmentsPageProps) {
  const [appliedFilters, setAppliedFilters] =
    useState<AssignmentFilters>(emptyAssignmentFilters)
  const { assignments, load, retry } = useAssignmentsList(userId, appliedFilters)

  const hasFilters =
    appliedFilters.query !== '' ||
    appliedFilters.status !== 'all' ||
    appliedFilters.courseId !== 'all'

  const loading = load.status === 'loading'

  // Сбрасывает фильтры: меняются и поля формы, и запрос.
  function resetFilters() {
    setAppliedFilters(emptyAssignmentFilters)
  }

  return (
    <section>
      <h1>Мои задания</h1>
      <Link to="/assignments/new">Добавить задание</Link>

      <AssignmentFiltersForm
        value={appliedFilters}
        pending={loading}
        onApply={setAppliedFilters}
      />

      <AssignmentsStatus load={load} onRetry={retry} />

      {load.status === 'success' && assignments.length === 0 && (
        hasFilters ? (
          <div>
            <p>Ничего не найдено: нет заданий, подходящих под фильтры.</p>
            <button type="button" onClick={resetFilters}>Сбросить фильтры</button>
          </div>
        ) : (
          <p>
            Заданий пока нет.{' '}
            <Link to="/assignments/new">Создайте первое задание</Link>
          </p>
        )
      )}

      {load.status !== 'error' && assignments.length > 0 && (
        <div
          className={loading ? 'assignment-list is-stale' : 'assignment-list'}
          aria-busy={loading}
        >
          {assignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              courseName={assignment.courseName}
            />
          ))}
        </div>
      )}
    </section>
  )
}
