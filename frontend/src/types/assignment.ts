export type AssignmentStatus = 'todo' | 'in_progress' | 'done'
export type AssignmentDifficulty = 'easy' | 'medium' | 'hard'

export type Assignment = {
  id: string
  title: string
  description: string
  // id курса (course_id в базе)
  course: string
  // название курса из вложенного select
  courseName: string
  deadline: string
  status: AssignmentStatus
  difficulty: AssignmentDifficulty
}

// Черновик формы: id и название курса задаёт база.
export type AssignmentDraft = Omit<Assignment, 'id' | 'courseName'>
