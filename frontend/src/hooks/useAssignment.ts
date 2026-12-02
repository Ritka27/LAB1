import { useEffect, useState } from 'react'
import { getAssignment } from '../services/assignments'
import type { Assignment } from '../types/assignment'

// Результат загрузки одной записи для конкретного запроса.
type Result = {
  key: string
  assignment: Assignment | null
  error: string | null
}

export type AssignmentLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; assignment: Assignment | null }

// Загружает одну запись по id; null в success означает «Задание не найдено».
export function useAssignment(id: string | undefined, userId: string | null) {
  const [result, setResult] = useState<Result | null>(null)
  const [attempt, setAttempt] = useState(0)

  const key = JSON.stringify([userId, id, attempt])

  useEffect(() => {
    if (id === undefined || userId === null) return
    // Поздний ответ после смены адреса или пользователя отбрасывается.
    let active = true
    const requestKey = JSON.stringify([userId, id, attempt])

    getAssignment(id)
      .then((assignment) => {
        if (active) setResult({ key: requestKey, assignment, error: null })
      })
      .catch((error: unknown) => {
        if (!active) return
        const message =
          error instanceof Error ? error.message : 'Не удалось загрузить задание.'
        setResult({ key: requestKey, assignment: null, error: message })
      })

    return () => {
      active = false
    }
  }, [id, userId, attempt])

  let load: AssignmentLoad
  if (id === undefined) load = { status: 'success', assignment: null }
  else if (result === null || result.key !== key) load = { status: 'loading' }
  else if (result.error !== null) load = { status: 'error', message: result.error }
  else load = { status: 'success', assignment: result.assignment }

  // Повторяет загрузку записи.
  function retry() {
    setAttempt((current) => current + 1)
  }

  return { load, retry }
}
