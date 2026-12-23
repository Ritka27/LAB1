import { createApp } from './app.js'
import { readConfig } from './env.js'
import { createTokenVerifier, createUserClientFactory } from './supabase.js'

const config = readConfig()

const app = createApp({
  frontendOrigin: config.frontendOrigins,
  verifyToken: createTokenVerifier(config),
  createUserClient: createUserClientFactory(config),
})

app.listen(config.port, config.host, (error) => {
  if (error) throw error
  console.log(`API is listening on ${config.host}:${config.port}`)
})
