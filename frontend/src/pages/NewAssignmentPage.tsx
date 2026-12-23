import { useNavigate } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { createAssignment } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'

const emptyAssignment: AssignmentDraft = {
  title: '',
  description: '',
  course: '',
  deadline: '',
  status: 'todo',
  difficulty: 'medium',
}

export function NewAssignmentPage() {
  const navigate = useNavigate()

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
