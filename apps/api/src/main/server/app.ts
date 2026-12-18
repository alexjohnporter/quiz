import type { ApiEnv } from '@quiz/shared'
import { Hono } from 'hono'
import { auth } from '../../auth/better-auth'
import { requireAuth } from '../../auth/better-auth/require-auth'
import { createContainer } from '../container'

export function createApp(): Hono<ApiEnv> {
  const app = new Hono<ApiEnv>()

  app.all('/api/auth/*', (c) => auth.handler(c.req.raw))

  app.get('/', (c) => c.text('Quiz API'))
  app.get('/health', (c) => c.json({ status: 'ok', uptime: process.uptime() }))

  const { authoringRouter } = createContainer()
  app.use('/quizzes', requireAuth)
  app.use('/quizzes/*', requireAuth)
  app.route('/quizzes', authoringRouter)

  return app
}
