import test from 'node:test'
import assert from 'node:assert/strict'
import { parseOrigins, readConfig } from './env.js'

const base = {
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  FRONTEND_ORIGIN: 'https://frontend.example',
}

test('valid config uses defaults for port and host', () => {
  const config = readConfig(base)
  assert.equal(config.port, 3000)
  assert.equal(config.host, '0.0.0.0')
  assert.deepEqual(config.frontendOrigins, ['https://frontend.example'])
})

test('missing required variables stop the start', () => {
  for (const name of Object.keys(base)) {
    assert.throws(() => readConfig({ ...base, [name]: '' }), new RegExp(name))
  }
})

test('PORT must be a positive integer', () => {
  for (const port of ['abc', '0', '-1', '30.5']) {
    assert.throws(() => readConfig({ ...base, PORT: port }), /PORT/, port)
  }
  assert.equal(readConfig({ ...base, PORT: '10000' }).port, 10000)
})

test('secret key and service_role are refused', () => {
  assert.throws(() => readConfig({ ...base, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' }), /secret/)
  const payload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')
  assert.throws(
    () => readConfig({ ...base, SUPABASE_PUBLISHABLE_KEY: `h.${payload}.s` }),
    /service_role/,
  )
})

test('origin must match exactly: no path, no trailing slash, no wildcard', () => {
  assert.deepEqual(parseOrigins('https://a.example, http://localhost:5173'), [
    'https://a.example',
    'http://localhost:5173',
  ])
  for (const bad of ['https://a.example/', 'https://a.example/app', '*', 'a.example', ',']) {
    assert.throws(() => parseOrigins(bad), /FRONTEND_ORIGIN/, bad)
  }
})
