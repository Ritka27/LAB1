import test from 'node:test'
import assert from 'node:assert/strict'
import { loadAllAssignmentsForSummary, parseCreateAssignment } from './assignments.js'
import { parseDateRange } from './dateRange.js'
import { HttpError, mapSupabaseError } from './errors.js'
import { createFakeClient } from './testing.js'

const valid = {
  title: '  Лабораторная 9  ',
  description: 'Подключить Node к Supabase',
  course: 'web',
  deadline: '2027-01-15',
  status: 'todo',
  difficulty: 'medium',
}

// Возвращает fields из ошибки 400 или падает, если ошибки нет.
function fieldsOf(value: unknown): Record<string, string> {
  try {
    parseCreateAssignment(value)
  } catch (error) {
    assert.ok(error instanceof HttpError)
    assert.equal(error.status, 400)
    return error.fields ?? {}
  }
  assert.fail('ожидалась ошибка валидации')
}

test('valid input is trimmed and normalized', () => {
  assert.deepEqual(parseCreateAssignment(valid), { ...valid, title: 'Лабораторная 9' })
})

test('owner_id, id and created_at are rejected', () => {
  for (const key of ['owner_id', 'id', 'created_at']) {
    assert.ok(key in fieldsOf({ ...valid, [key]: 'x' }), key)
  }
})

test('unknown field, wrong types and bad values are rejected', () => {
  assert.ok('extra' in fieldsOf({ ...valid, extra: 1 }))
  assert.ok('title' in fieldsOf({ ...valid, title: 'ab' }))
  assert.ok('title' in fieldsOf({ ...valid, title: 'x'.repeat(101) }))
  assert.ok('title' in fieldsOf({ ...valid, title: 5 }))
  assert.ok('description' in fieldsOf({ ...valid, description: 'коротко' }))
  assert.ok('course' in fieldsOf({ ...valid, course: '   ' }))
  assert.ok('deadline' in fieldsOf({ ...valid, deadline: '2027-02-30' }))
  assert.ok('status' in fieldsOf({ ...valid, status: 'new' }))
  assert.ok('difficulty' in fieldsOf({ ...valid, difficulty: 'easy-ish' }))
})

test('non-object body is rejected', () => {
  for (const body of [null, 'x', 5, []]) {
    assert.throws(() => parseCreateAssignment(body), HttpError)
  }
})

test('date range accepts one day and both borders', () => {
  assert.deepEqual(parseDateRange({ from: '2027-01-01', to: '2027-01-01' }), {
    from: '2027-01-01',
    to: '2027-01-01',
  })
  assert.doesNotThrow(() => parseDateRange({ from: '2026-01-01', to: '2027-12-31' })) // 729 дней
})

test('date range rejects bad borders', () => {
  const bad = [
    {},
    { from: '2027-01-01' },
    { from: '2027-02-30', to: '2027-03-01' },
    { from: '2027-01-02', to: '2027-01-01' },
    { from: '2025-01-01', to: '2027-01-02' }, // 731 день
    { from: ['2027-01-01', '2027-01-02'], to: '2027-01-03' },
  ]
  for (const query of bad) {
    assert.throws(() => parseDateRange(query), HttpError, JSON.stringify(query))
  }
})

test('summary reads all pages until a short page', async () => {
  const rows = Array.from({ length: 1203 }, (_, i) => ({
    status: i % 2 ? 'done' : 'todo',
    deadline: '2027-01-15',
  }))
  const { client, log } = createFakeClient({ rows })
  const items = await loadAllAssignmentsForSummary(client, { from: '2027-01-01', to: '2027-01-31' })
  assert.equal(items.length, 1203)
  assert.deepEqual(log.ranges, [[0, 499], [500, 999], [1000, 1499]])
})

test('summary with exactly one full page asks for the next page', async () => {
  const rows = Array.from({ length: 500 }, () => ({ status: 'todo', deadline: '2027-01-15' }))
  const { client, log } = createFakeClient({ rows })
  const items = await loadAllAssignmentsForSummary(client, { from: '2027-01-01', to: '2027-01-31' })
  assert.equal(items.length, 500)
  assert.equal(log.ranges.length, 2)
})

test('mapSupabaseError keeps unexpected errors as 500', () => {
  assert.equal(mapSupabaseError({ code: '23503' }).status, 400)
  assert.equal(mapSupabaseError({ code: '23514' }).status, 400)
  assert.equal(mapSupabaseError({ code: 'PGRST301' }).status, 401)
  const quiet = mapSupabaseError({ code: '', message: 'fetch failed' })
  assert.equal(quiet.status, 500)
  assert.equal(quiet.message, 'Ошибка сервера')
})
