import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { apiFetch } from './api'
import type { Assignment, AssignmentDraft } from '../types/assignment'
// ФИЛЬТРЫ: что можно искать
export type AssignmentFilters = {
  query: string
  status: 'all' | Assignment['status']
  courseId: 'all' | string
}
// пустые фильтры: старт и кнопка «Сбросить»
export const emptyAssignmentFilters: AssignmentFilters = {
  query: '',
  status: 'all',
  courseId: 'all',
}
// максимальная длина поиска
export const maxSearchLength = 100
// так задание выглядит В БАЗЕ
type AssignmentRow = {
  id: string
  owner_id: string
  course_id: string
  title: string
  description: string
  deadline: string
  status: Assignment['status']
  difficulty: Assignment['difficulty']
  created_at: string
  courses: { id: string; name: string } | null
}
// что просим у базы (courses = название курса)
const assignmentColumns = `
  id, owner_id, course_id, title, description,
  deadline, status, difficulty, created_at,
  courses(id, name)
`
// ИЗ БАЗЫ в приложение
function fromRow(row: Omit<AssignmentRow, 'owner_id'>): Assignment {
  if (row.courses === null) {
    throw new Error(
      `Нарушена согласованность данных: у задания ${row.id} нет курса ${row.course_id}.`,
    )
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    course: row.course_id,
    courseName: row.courses.name,
    deadline: row.deadline,
    status: row.status,
    difficulty: row.difficulty,
  }
}
// ИЗ ФОРМЫ в базу (владельца ставит сама база)
function toWrite(draft: AssignmentDraft) {
  return {
    course_id: draft.course,
    title: draft.title.trim(),
    description: draft.description.trim(),
    deadline: draft.deadline,
    status: draft.status,
    difficulty: draft.difficulty,
  }
}
// понятный текст ошибки
function failure(action: string, error: PostgrestError): Error {
  if (error.code === '23503') { // 23503 = нарушен внешний ключ
    return new Error(
      `Не удалось ${action}: запись связана с другими данными (курс не найден в справочнике или на запись ссылаются другие строки).`,
    )
  }
  return new Error(`Не удалось ${action}: ${error.message}`)
}
// ЧТЕНИЕ СПИСКА с фильтрами
export async function getAssignments(
  filters: AssignmentFilters,
): Promise<Assignment[]> {
  let request = supabase
    .from('assignments')
    .select(assignmentColumns)
    .order('created_at', { ascending: false })

  const query = filters.query.trim().slice(0, maxSearchLength)
  if (query) request = request.ilike('title', `%${query}%`) // поиск по названию
  if (filters.status !== 'all') request = request.eq('status', filters.status) // фильтр по статусу
  if (filters.courseId !== 'all') { // фильтр по курсу
    request = request.eq('course_id', filters.courseId)
  }

  const { data, error } = await request // здесь запрос уходит в сеть
    .overrideTypes<AssignmentRow[], { merge: false }>()

  if (error) throw failure('загрузить задания', error)
  return data.map(fromRow) // переводим каждую строку
}
// ЧТЕНИЕ ОДНОГО задания по id
export async function getAssignment(id: string): Promise<Assignment | null> {
  const { data, error } = await supabase
    .from('assignments')
    .select(assignmentColumns)
    .eq('id', id)
    .maybeSingle()
    .overrideTypes<AssignmentRow, { merge: false }>()

  if (error) throw failure('загрузить задание', error)
  return data === null ? null : fromRow(data) // null = нет такой записи или она чужая
}
// СОЗДАНИЕ через Node API (React → Node → Supabase); владельца назначает сервер
export async function createAssignmentViaApi(
  draft: AssignmentDraft,
  accessToken: string,
): Promise<Assignment> {
  const row = await apiFetch<Omit<AssignmentRow, 'owner_id'>>('/api/tasks', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      title: draft.title.trim(),
      description: draft.description.trim(),
      course: draft.course,
      deadline: draft.deadline,
      status: draft.status,
      difficulty: draft.difficulty,
    }),
  })
  return fromRow(row)
}
// ИЗМЕНЕНИЕ
export async function updateAssignment(
  id: string,
  draft: AssignmentDraft,
): Promise<Assignment> {
  const { data, error } = await supabase
    .from('assignments')
    .update(toWrite(draft))
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) throw failure('изменить задание', error)
  if (data === null) throw new Error('Задание не найдено') // ничего не изменилось
  const saved = await getAssignment(data.id)
  if (saved === null) throw new Error('Задание не найдено')
  return saved
}
// УДАЛЕНИЕ
export async function deleteAssignment(id: string): Promise<void> {
  const { error } = await supabase.from('assignments').delete().eq('id', id)
  if (error) throw failure('удалить задание', error)
}
