import type { AssignmentsLoad } from '../types/assignmentsLoad'

type AssignmentsStatusProps = {
  load: AssignmentsLoad
  onRetry: () => void
}

// Показывает загрузку списка или ошибку с кнопкой «Повторить».
export function AssignmentsStatus({ load, onRetry }: AssignmentsStatusProps) {
  if (load.status === 'loading') {
    return <p role="status" className="course-status">Загружаем задания…</p>
  }
  if (load.status === 'error') {
    return (
      <div className="course-status course-status-error">
        <p role="alert">{load.message}</p>
        <button type="button" onClick={onRetry}>Повторить</button>
      </div>
    )
  }
  return null
}
