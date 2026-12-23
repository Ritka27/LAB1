import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'
import { createFakeClient } from './testing.js'

const tokenA = 'token-of-a'
const tokenB = 'token-of-b'
const users: Record<string, string> = { [tokenA]: 'user-a', [tokenB]: 'user-b' }
const log = { token: '', inserted: [] as unknown[], ranges: [] as [number, number][] }

let server: Server
let baseUrl: string

before(async () => {
  server = createApp({
    frontendOrigin: 'http://localhost:5173',
    verifyToken: async (token) => users[token] ?? null,
    createUserClient: (token) =>
      createFakeClient({
        token,
        log,
        rows: [
          { status: 'todo', deadline: '2020-01-01' },
          { status: 'done', deadline: '2020-01-02' },
        ],
      }).client,
  }).listen(0)
  await once(server, 'listening')
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`
})

after(() => {
  server.close()
})

// Отправляет запрос и возвращает статус и разобранный ответ.
async function call(method: string, path: string, body?: string, token?: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body,
  })
  return { status: response.status, payload: await response.json() }
}

const validBody = JSON.stringify({
  title: 'Лабораторная 9',
  description: 'Подключить Node к Supabase',
  course: 'web',
  deadline: '2027-01-15',
  status: 'todo',
  difficulty: 'medium',
})
const summaryPath = '/api/summary?from=2020-01-01&to=2020-12-31'

test('health returns 200', async () => {
  const result = await call('GET', '/api/health')
  assert.equal(result.status, 200)
  assert.deepEqual(result.payload, { status: 'ok' })
})

test('protected routes without a token return 401', async () => {
  for (const [method, path] of [['POST', '/api/tasks'], ['GET', summaryPath]]) {
    const result = await call(method, path, method === 'POST' ? validBody : undefined)
    assert.equal(result.status, 401, path)
    assert.equal(result.payload.error.code, 'UNAUTHORIZED')
  }
})

test('wrong header shape and unknown token return 401', async () => {
  const basic = await fetch(`${baseUrl}/api/summary`, {
    headers: { Authorization: 'Basic abc' },
  })
  assert.equal(basic.status, 401)
  const empty = await fetch(`${baseUrl}/api/summary`, {
    headers: { Authorization: 'Bearer ' },
  })
  assert.equal(empty.status, 401)
  const unknown = await call('GET', summaryPath, undefined, 'random-string')
  assert.equal(unknown.status, 401)
  assert.deepEqual(Object.keys(unknown.payload.error).sort(), ['code', 'message'])
})

test('POST /api/tasks returns 201 and uses the verified user id and own client', async () => {
  log.inserted.length = 0
  const result = await call('POST', '/api/tasks', validBody, tokenA)
  assert.equal(result.status, 201)
  assert.equal(result.payload.data.title, 'Лабораторная 9')
  assert.equal((log.inserted[0] as { owner_id: string }).owner_id, 'user-a')
  assert.equal(log.token, tokenA)
  await call('POST', '/api/tasks', validBody, tokenB)
  assert.equal((log.inserted[1] as { owner_id: string }).owner_id, 'user-b')
})

test('POST with owner_id returns 400 and inserts nothing', async () => {
  log.inserted.length = 0
  const body = JSON.stringify({ ...JSON.parse(validBody), owner_id: 'user-b' })
  const result = await call('POST', '/api/tasks', body, tokenA)
  assert.equal(result.status, 400)
  assert.equal(result.payload.error.code, 'VALIDATION_ERROR')
  assert.ok(result.payload.error.fields.owner_id)
  assert.equal(log.inserted.length, 0)
})

test('POST with invalid fields returns 400 with fields', async () => {
  const body = JSON.stringify({ ...JSON.parse(validBody), status: 'new', title: 'a' })
  const result = await call('POST', '/api/tasks', body, tokenA)
  assert.equal(result.status, 400)
  assert.deepEqual(Object.keys(result.payload.error.fields).sort(), ['status', 'title'])
})

test('GET /api/summary counts rows read on the server', async () => {
  const result = await call('GET', summaryPath, undefined, tokenA)
  assert.equal(result.status, 200)
  assert.deepEqual(result.payload, { data: { active: 1, completed: 1, overdue: 1 } })
})

test('GET /api/summary with bad period returns 400', async () => {
  for (const query of ['', '?from=2020-01-02&to=2020-01-01', '?from=x&to=y']) {
    const result = await call('GET', `/api/summary${query}`, undefined, tokenA)
    assert.equal(result.status, 400, query)
    assert.equal(result.payload.error.code, 'VALIDATION_ERROR')
  }
})

test('temporary POST /api/summary/:kind is removed', async () => {
  const result = await call('POST', '/api/summary/tasks', '{"items":[]}', tokenA)
  assert.equal(result.status, 404)
})

test('broken JSON returns 400 without stack trace', async () => {
  const result = await call('POST', '/api/tasks', '{"title":', tokenA)
  assert.equal(result.status, 400)
  assert.deepEqual(result.payload, {
    error: { code: 'INVALID_JSON', message: 'Некорректный JSON' },
  })
})

test('body over 100kb returns 413', async () => {
  const body = JSON.stringify({ ...JSON.parse(validBody), padding: 'x'.repeat(110_000) })
  const result = await call('POST', '/api/tasks', body, tokenA)
  assert.equal(result.status, 413)
  assert.equal(result.payload.error.code, 'PAYLOAD_TOO_LARGE')
})

test('unknown route returns 404', async () => {
  const result = await call('GET', '/api/unknown')
  assert.equal(result.status, 404)
  assert.equal(result.payload.error.code, 'NOT_FOUND')
})

test('CORS: preflight allows only the exact origin, methods and headers', async () => {
  const preflight = (origin: string) =>
    fetch(`${baseUrl}/api/tasks`, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,content-type',
      },
    })
  const allowed = await preflight('http://localhost:5173')
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  assert.equal(allowed.headers.get('access-control-allow-methods'), 'GET,POST,PATCH,DELETE,OPTIONS')
  assert.match(allowed.headers.get('access-control-allow-headers') ?? '', /Authorization/)
  for (const origin of ['http://localhost:5173/', 'https://evil.example']) {
    const denied = await preflight(origin)
    assert.notEqual(denied.headers.get('access-control-allow-origin'), origin, origin)
  }
})
