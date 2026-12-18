import type { ApiEnv, SessionUser } from '@quiz/shared'
import type { MiddlewareHandler } from 'hono'
import { auth } from './index'

/**
 * Resolve the authenticated leader from the session cookie. Only the
 * presentation layer calls this; domain/application see opaque IDs.
 */
export const requireAuth: MiddlewareHandler<ApiEnv> = async (c, next) => {
  const result = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!result) return c.json({ error: 'Unauthorized' }, 401)
  c.set('user', result.user as SessionUser)
  await next()
}
