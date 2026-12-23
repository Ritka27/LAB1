import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'

let server: Server
let baseUrl: string

before(async () => {
  server = createApp('http://localhost:5173').listen(0)
  await once(server, 'listening')
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`
})

after(() => {
  server.close()
})

// Отправляет POST с готовой строкой тела и возвращает статус и разобранный ответ.
async function post(path: string, body: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
  return { status: response.status, payload: await response.json() }
}

test('health returns 200', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('valid body returns 200', async () => {
  const result = await post(
    '/api/summary/tasks',
    JSON.stringify({ items: [{ status: 'todo', dueDate: null }] }),
  )
  assert.equal(result.status, 200)
  assert.deepEqual(result.payload, {
    data: { active: 1, completed: 0, overdue: 0 },
  })
})

test('invalid bodies return 400', async () => {
  const bodies = [
    '{}',
    '[]',
    '{"items":"x"}',
    '{"items":[null]}',
    '{"items":[{"status":"new","dueDate":null}]}',
    '{"items":[{"status":"todo"}]}',
    '{"items":[{"status":"todo","dueDate":"2026-02-30"}]}',
    '{"items":[{"status":"todo","dueDate":"30.09.2026"}]}',
    JSON.stringify({ items: Array(501).fill({ status: 'todo', dueDate: null }) }),
  ]
  for (const body of bodies) {
    const result = await post('/api/summary/tasks', body)
    assert.equal(result.status, 400, body.slice(0, 80))
    assert.equal(result.payload.error.code, 'VALIDATION_ERROR')
  }
})

test('broken JSON returns 400 without stack trace', async () => {
  const result = await post('/api/summary/tasks', '{"items":')
  assert.equal(result.status, 400)
  assert.deepEqual(result.payload, {
    error: { code: 'INVALID_JSON', message: 'Некорректный JSON' },
  })
})

test('body over 100kb is rejected in the same error format', async () => {
  const result = await post(
    '/api/summary/tasks',
    JSON.stringify({ items: [], padding: 'x'.repeat(110_000) }),
  )
  assert.equal(result.status, 413)
  assert.equal(result.payload.error.code, 'PAYLOAD_TOO_LARGE')
})

test('unknown kind and unknown route return 404', async () => {
  for (const path of ['/api/summary/habits', '/api/unknown']) {
    const result = await post(path, '{"items":[]}')
    assert.equal(result.status, 404, path)
    assert.equal(result.payload.error.code, 'NOT_FOUND')
  }
})
