import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateTaskSummary } from './summary.js'

test('empty task list', () => {
  assert.deepEqual(calculateTaskSummary([], '2026-09-22'), {
    active: 0,
    completed: 0,
    overdue: 0,
  })
})

test('today is not overdue and completed is excluded', () => {
  const result = calculateTaskSummary(
    [
      { status: 'todo', dueDate: '2026-09-22' },
      { status: 'done', dueDate: '2026-09-20' },
      { status: 'in_progress', dueDate: '2026-09-21' },
    ],
    '2026-09-22',
  )
  assert.deepEqual(result, { active: 2, completed: 1, overdue: 1 })
})
