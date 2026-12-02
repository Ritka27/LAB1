import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Assignment, AssignmentDraft } from '../types/assignment'

// Фильтры списка. 'all' и пустая строка существуют только в интерфейсе, в базу не уходят.
export type AssignmentFilters = {
  query: string
  status: 'all' | Assignment['status']
  courseId: 'all' | string
}

export const emptyAssignmentFilters: AssignmentFilters = {
  query: '',
  status: 'all',
  courseId: 'all',
}

// Предел длины строки поиска.
export const maxSearchLength = 100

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
  // Вложенный объект по внешнему ключу assignments_course_id_fkey.
  courses: { id: string; name: string } | null
}

const assignmentColumns = `
  id, owner_id, course_id, title, description,
  deadline, status, difficulty, created_at,
  courses(id, name)
`

// Преобразует строку базы в запись интерфейса; без курса — ошибка согласованности.
function fromRow(row: AssignmentRow): Assignment {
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

// Собирает данные для записи; owner_id не отправляем: его задаёт база.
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

// Формирует понятное сообщение; код 23503 — нарушение внешнего ключа.
function failure(action: string, error: PostgrestError): Error {
  if (error.code === '23503') {
    return new Error(
      `Не удалось ${action}: запись связана с другими данными (курс не найден в справочнике или на запись ссылаются другие строки).`,
    )
  }
  return new Error(`Не удалось ${action}: ${error.message}`)
}

// Загружает список с фильтрами; свои строки отбирает RLS, owner_id не добавляем.
export async function getAssignments(
  filters: AssignmentFilters,
): Promise<Assignment[]> {
  let request = supabase
    .from('assignments')
    .select(assignmentColumns)
    .order('created_at', { ascending: false })

  // В ilike символы % и _ служат шаблоном, поэтому длину строки ограничиваем.
  const query = filters.query.trim().slice(0, maxSearchLength)
  if (query) request = request.ilike('title', `%${query}%`)
  if (filters.status !== 'all') request = request.eq('status', filters.status)
  if (filters.courseId !== 'all') {
    request = request.eq('course_id', filters.courseId)
  }

  const { data, error } = await request
    .overrideTypes<AssignmentRow[], { merge: false }>()

  if (error) throw failure('загрузить задания', error)
  return data.map(fromRow)
}

// Загружает одну запись; чужая и несуществующая неразличимы (null).
export async function getAssignment(id: string): Promise<Assignment | null> {
  const { data, error } = await supabase
    .from('assignments')
    .select(assignmentColumns)
    .eq('id', id)
    .maybeSingle()
    .overrideTypes<AssignmentRow, { merge: false }>()

  if (error) throw failure('загрузить задание', error)
  return data === null ? null : fromRow(data)
}

// Создаёт запись и заново загружает её с тем же select.
export async function createAssignment(draft: AssignmentDraft): Promise<Assignment> {
  const { data, error } = await supabase
    .from('assignments')
    .insert(toWrite(draft))
    .select('id')
    .single()

  if (error) throw failure('создать задание', error)
  const saved = await getAssignment(data.id)
  if (saved === null) throw new Error('Задание не найдено')
  return saved
}

// Обновляет запись и заново загружает её; 0 изменённых строк — «Задание не найдено».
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
  if (data === null) throw new Error('Задание не найдено')
  const saved = await getAssignment(data.id)
  if (saved === null) throw new Error('Задание не найдено')
  return saved
}

// Удаляет запись; ошибку 23503 объясняет failure.
export async function deleteAssignment(id: string): Promise<void> {
  const { error } = await supabase.from('assignments').delete().eq('id', id)
  if (error) throw failure('удалить задание', error)
}
