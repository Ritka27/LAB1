import { createApp } from './app.js'
import { readConfig } from './env.js'
import { createTokenVerifier, createUserClientFactory } from './supabase.js'

const config = readConfig()

const app = createApp({
  frontendOrigin: config.frontendOrigin,
  verifyToken: createTokenVerifier(config),
  createUserClient: createUserClientFactory(config),
})

app.listen(config.port, (error) => {
  if (error) throw error
  console.log(`API: http://localhost:${config.port}`)
})
