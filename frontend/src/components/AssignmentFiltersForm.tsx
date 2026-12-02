import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { useCourses } from '../hooks/useCourses'
import { statusLabels } from '../data/labels'
import { emptyAssignmentFilters, maxSearchLength } from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'
import type { AssignmentStatus } from '../types/assignment'

type AssignmentFiltersFormProps = {
  value: AssignmentFilters
  pending: boolean
  onApply: (filters: AssignmentFilters) => void
}

// Проверяет, что строка из select — допустимый статус или 'all'.
function isStatusFilter(value: string): value is AssignmentStatus | 'all' {
  return (
    value === 'all' ||
    value === 'todo' ||
    value === 'in_progress' ||
    value === 'done'
  )
}

// Панель фильтров: поиск, статус и курс; применяется только по отправке формы.
export function AssignmentFiltersForm({
  value,
  pending,
  onApply,
}: AssignmentFiltersFormProps) {
  const [draft, setDraft] = useState<AssignmentFilters>(value)
  const [syncedValue, setSyncedValue] = useState<AssignmentFilters>(value)
  const { load } = useCourses()

  // Если применённые фильтры изменились снаружи (сброс), поля берут их значения.
  if (syncedValue !== value) {
    setSyncedValue(value)
    setDraft(value)
  }

  const courses = load.status === 'success' ? load.data : []

  // Применяет черновик; строка поиска предварительно обрезается.
  function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply({ ...draft, query: draft.query.trim() })
  }

  // Сбрасывает поля формы и сразу применяет пустые фильтры.
  function reset() {
    setDraft(emptyAssignmentFilters)
    onApply(emptyAssignmentFilters)
  }

  return (
    <form className="filter" onSubmit={submit}>
      <label htmlFor="filter-query">Название</label>
      <input
        id="filter-query"
        type="search"
        value={draft.query}
        maxLength={maxSearchLength}
        onChange={(e) => setDraft({ ...draft, query: e.target.value })}
      />

      <label htmlFor="filter-status">Статус</label>
      <select
        id="filter-status"
        value={draft.status}
        onChange={(e) => {
          const status = e.target.value
          if (isStatusFilter(status)) setDraft({ ...draft, status })
        }}
      >
        <option value="all">Все</option>
        <option value="todo">{statusLabels.todo}</option>
        <option value="in_progress">{statusLabels.in_progress}</option>
        <option value="done">{statusLabels.done}</option>
      </select>

      <label htmlFor="filter-course">Курс</label>
      <select
        id="filter-course"
        value={draft.courseId}
        onChange={(e) => setDraft({ ...draft, courseId: e.target.value })}
      >
        <option value="all">Все</option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.name}
          </option>
        ))}
      </select>

      <button type="submit" disabled={pending}>Применить</button>
      <button type="button" onClick={reset} disabled={pending}>Сбросить</button>
    </form>
  )
}
