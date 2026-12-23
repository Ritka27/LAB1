import { createApp } from './app.js'

const port = Number(process.env.PORT ?? 3000)
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

createApp(frontendOrigin).listen(port, (error) => {
  if (error) throw error
  console.log(`API: http://localhost:${port}`)
})
