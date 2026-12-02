import { useNavigate } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { createAssignment } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'

// Пустой черновик новой записи.
const emptyAssignment: AssignmentDraft = {
  title: '',
  description: '',
  course: '',
  deadline: '',
  status: 'todo',
  difficulty: 'medium',
}

// Страница создания: сохраняет запись и открывает её карточку после ответа сервера.
export function NewAssignmentPage() {
  const navigate = useNavigate()

  // Создаёт запись, дожидается её повторной загрузки и переходит на карточку.
  async function handleSave(draft: AssignmentDraft) {
    const saved = await createAssignment(draft)
    navigate(`/assignments/${saved.id}`)
  }

  return (
    <section>
      <h1>Создание задания</h1>
      <AssignmentForm
        initialValues={emptyAssignment}
        onSave={handleSave}
        onCancel={() => navigate('/assignments')}
      />
    </section>
  )
}
