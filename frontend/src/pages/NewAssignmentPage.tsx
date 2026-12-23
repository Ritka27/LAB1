import { useNavigate } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { createAssignmentViaApi } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'

const emptyAssignment: AssignmentDraft = {
  title: '',
  description: '',
  course: '',
  deadline: '',
  status: 'todo',
  difficulty: 'medium',
}

export function NewAssignmentPage({ accessToken }: { accessToken: string }) {
  const navigate = useNavigate()

  async function handleSave(draft: AssignmentDraft) {
    const saved = await createAssignmentViaApi(draft, accessToken)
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
