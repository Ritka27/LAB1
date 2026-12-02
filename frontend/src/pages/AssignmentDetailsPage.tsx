import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { difficultyLabels, statusLabels } from '../data/labels'
import { useAssignment } from '../hooks/useAssignment'
import { deleteAssignment } from '../services/assignments'

type AssignmentDetailsPageProps = {
  userId: string | null
}

// Карточка задания: загружает запись по id, поэтому работает после F5 и по прямому адресу.
export function AssignmentDetailsPage({ userId }: AssignmentDetailsPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { load, retry } = useAssignment(id, userId)
  const [deletePending, setDeletePending] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  if (load.status === 'loading') {
    return (
      <section>
        <p role="status" className="course-status">Загружаем задание…</p>
      </section>
    )
  }

  if (load.status === 'error') {
    return (
      <section>
        <div className="course-status course-status-error">
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
        <p>
          <Link to="/assignments">К списку заданий</Link>
        </p>
      </section>
    )
  }

  const assignment = load.assignment

  // Чужой id выглядит так же, как несуществующий.
  if (!assignment) {
    return (
      <section>
        <h1>Задание не найдено</h1>
        <p>Такого задания нет или оно вам недоступно.</p>
        <Link to="/assignments">К списку заданий</Link>
      </section>
    )
  }

  // Удаляет запись после подтверждения и возвращает к списку, который загрузится заново.
  async function handleDelete() {
    if (!assignment || deletePending) return
    if (!window.confirm(`Удалить задание «${assignment.title}»?`)) return
    setDeletePending(true)
    setDeleteError('')
    try {
      await deleteAssignment(assignment.id)
      navigate('/assignments', { replace: true })
    } catch (error: unknown) {
      setDeleteError(error instanceof Error ? error.message : 'Не удалось удалить задание.')
    } finally {
      setDeletePending(false)
    }
  }

  return (
    <section>
      <h1>{assignment.title}</h1>
      <p>{assignment.description}</p>
      <p>Курс: {assignment.courseName}</p>
      <p>Дедлайн: {assignment.deadline}</p>
      <p>Статус: {statusLabels[assignment.status]}</p>
      <p>Сложность: {difficultyLabels[assignment.difficulty]}</p>

      {deleteError && <p role="alert" className="form-error">{deleteError}</p>}

      <div className="details-actions">
        <Link
          className="button button-primary"
          to={`/assignments/${assignment.id}/edit`}
        >
          Изменить
        </Link>
        <button
          type="button"
          className="button button-danger"
          onClick={() => void handleDelete()}
          disabled={deletePending}
        >
          {deletePending ? 'Удаляем…' : 'Удалить'}
        </button>
      </div>

      <p>
        <Link to="/assignments">К списку заданий</Link>
      </p>
    </section>
  )
}
