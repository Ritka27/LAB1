import { Link, useNavigate, useParams } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { useAssignment } from '../hooks/useAssignment'
import { updateAssignment } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'

type EditAssignmentPageProps = {
  userId: string | null
}

// Страница редактирования: сама загружает запись по id и сохраняет изменения.
export function EditAssignmentPage({ userId }: EditAssignmentPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { load, retry } = useAssignment(id, userId)

  if (load.status === 'loading') {
    return (
      <section>
        <h1>Редактирование задания</h1>
        <p role="status" className="course-status">Загружаем задание…</p>
      </section>
    )
  }

  if (load.status === 'error') {
    return (
      <section>
        <h1>Редактирование задания</h1>
        <div className="course-status course-status-error">
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      </section>
    )
  }

  const assignment = load.assignment

  if (!assignment) {
    return (
      <section>
        <h1>Задание не найдено</h1>
        <p>Редактировать нечего: такого задания нет или оно вам недоступно.</p>
        <Link to="/assignments">К списку заданий</Link>
      </section>
    )
  }

  const initialValues: AssignmentDraft = {
    title: assignment.title,
    description: assignment.description,
    course: assignment.course,
    deadline: assignment.deadline,
    status: assignment.status,
    difficulty: assignment.difficulty,
  }

  // Сохраняет изменения, ждёт повторной загрузки записи и только потом открывает карточку.
  async function handleSave(draft: AssignmentDraft) {
    if (!assignment) return
    const saved = await updateAssignment(assignment.id, draft)
    navigate(`/assignments/${saved.id}`)
  }

  return (
    <section>
      <h1>Редактирование задания</h1>
      <AssignmentForm
        // Для другой записи форма создаётся заново.
        key={assignment.id}
        initialValues={initialValues}
        onSave={handleSave}
        onCancel={() => navigate(`/assignments/${assignment.id}`)}
      />
    </section>
  )
}
