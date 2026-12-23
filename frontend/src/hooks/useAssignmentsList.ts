import { useEffect, useState } from 'react'
import { getAssignments } from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'
import type { Assignment } from '../types/assignment'
import type { AssignmentsLoad } from '../types/assignmentsLoad'

type Result = {
  userId: string
  key: string
  assignments: Assignment[]
  error: string | null
}

export function useAssignmentsList(userId: string | null, filters: AssignmentFilters) {
  const [result, setResult] = useState<Result | null>(null)
  const [attempt, setAttempt] = useState(0)

  const key = JSON.stringify([userId, filters, attempt])

  useEffect(() => {
    if (userId === null) return
    let active = true
    const requestKey = JSON.stringify([userId, filters, attempt])

    getAssignments(filters)
      .then((data) => {
        if (active) {
          setResult({ userId, key: requestKey, assignments: data, error: null })
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        const message =
          error instanceof Error ? error.message : 'Не удалось загрузить задания.'
        setResult((prev) => ({
          userId,
          key: requestKey,
          assignments: prev !== null && prev.userId === userId ? prev.assignments : [],
          error: message,
        }))
      })

    return () => {
      active = false
    }
  }, [userId, filters, attempt])

  const own = result !== null && result.userId === userId ? result : null
  const assignments = own === null ? [] : own.assignments

  let load: AssignmentsLoad
  if (userId === null) load = { status: 'idle' }
  else if (own === null || own.key !== key) load = { status: 'loading' }
  else if (own.error !== null) load = { status: 'error', message: own.error }
  else load = { status: 'success' }

  function retry() {
    setAttempt((current) => current + 1)
  }

  return { assignments, load, retry }
}
