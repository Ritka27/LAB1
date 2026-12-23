import type { SupabaseClient } from '@supabase/supabase-js'
import { mapSupabaseError, validationError } from './errors.js'
import type { FieldErrors } from './errors.js'
import type { SummaryTask } from './summary.js'

export type AssignmentStatus = 'todo' | 'in_progress' | 'done'
export type AssignmentDifficulty = 'easy' | 'medium' | 'hard'

// Редактируемые поля задания. owner_id, id и created_at сюда не входят.
export type CreateAssignmentInput = {
  title: string
  description: string
  course: string
  deadline: string
  status: AssignmentStatus
  difficulty: AssignmentDifficulty
}

export const statuses: readonly AssignmentStatus[] = ['todo', 'in_progress', 'done']
export const difficulties: readonly AssignmentDifficulty[] = ['easy', 'medium', 'hard']
const allowedKeys = ['title', 'description', 'course', 'deadline', 'status', 'difficulty']
const forbiddenKeys = ['owner_id', 'id', 'created_at']
const maxDescription = 2000

// Столбцы, которые API возвращает после создания (без owner_id).
export const assignmentColumns =
  'id, course_id, title, description, deadline, status, difficulty, created_at, courses(id, name)'

// Проверяет, что строка является существующей календарной датой YYYY-MM-DD.
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// Проверяет тело POST и возвращает нормализованный объект или бросает 400 с fields.
export function parseCreateAssignment(value: unknown): CreateAssignmentInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw validationError('Ожидается JSON-объект')
  }
  const body = value as Record<string, unknown>
  const fields: FieldErrors = {}

  for (const key of Object.keys(body)) {
    if (forbiddenKeys.includes(key)) {
      fields[key] = 'Поле не принимается: его назначает сервер'
    } else if (!allowedKeys.includes(key)) {
      fields[key] = 'Неизвестное поле'
    }
  }

  const text = (key: string) => (typeof body[key] === 'string' ? body[key].trim() : '')
  const title = text('title')
  const description = text('description')
  const course = text('course')
  const deadline = text('deadline')

  if (title.length < 3 || title.length > 100) {
    fields.title = 'Название: от 3 до 100 символов'
  }
  if (description.length < 10 || description.length > maxDescription) {
    fields.description = `Описание: от 10 до ${maxDescription} символов`
  }
  if (!course || course.length > 100) fields.course = 'Выберите курс'
  if (!isCalendarDate(deadline)) fields.deadline = 'Дедлайн: дата в формате YYYY-MM-DD'
  if (!statuses.includes(body.status as AssignmentStatus)) {
    fields.status = `Статус: ${statuses.join(', ')}`
  }
  if (!difficulties.includes(body.difficulty as AssignmentDifficulty)) {
    fields.difficulty = `Сложность: ${difficulties.join(', ')}`
  }

  if (Object.keys(fields).length > 0) throw validationError('Проверьте поля', fields)
  return {
    title,
    description,
    course,
    deadline,
    status: body.status as AssignmentStatus,
    difficulty: body.difficulty as AssignmentDifficulty,
  }
}

// Вставляет задание от имени проверенного пользователя и возвращает сохранённую строку.
export async function insertAssignment(
  supabase: SupabaseClient,
  userId: string,
  input: CreateAssignmentInput,
) {
  const { data, error } = await supabase
    .from('assignments')
    .insert({
      owner_id: userId,
      course_id: input.course,
      title: input.title,
      description: input.description,
      deadline: input.deadline,
      status: input.status,
      difficulty: input.difficulty,
    })
    .select(assignmentColumns)
    .single()
  if (error) throw mapSupabaseError(error)
  return data
}

export const summaryPageSize = 500

// Читает все задания периода страницами по 500 строк (RLS оставляет только свои).
export async function loadAllAssignmentsForSummary(
  supabase: SupabaseClient,
  range: { from: string; to: string },
  pageSize = summaryPageSize,
): Promise<SummaryTask[]> {
  const result: SummaryTask[] = []
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('assignments')
      .select('status, deadline')
      .gte('deadline', range.from)
      .lte('deadline', range.to)
      .order('id', { ascending: true }) // стабильный порядок для постраничного чтения
      .range(offset, offset + pageSize - 1)
    if (error) throw mapSupabaseError(error)
    for (const row of data) {
      result.push({ status: row.status as AssignmentStatus, dueDate: row.deadline })
    }
    if (data.length < pageSize) return result
  }
}
