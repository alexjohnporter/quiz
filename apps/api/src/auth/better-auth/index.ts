import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { account, session, user, verification } from '@quiz/db'
import { betterAuth } from 'better-auth'
import { loadConfig } from '../../shared/infrastructure/config'
import { getDb } from '../../shared/infrastructure/db'

const config = loadConfig()

/**
 * BetterAuth instance — the single source of truth for leader auth, shared by
 * the web app and any future client. Mounted at `/api/auth/*` in `main/server`.
 */
export const auth = betterAuth({
  database: drizzleAdapter(getDb(), {
    provider: 'pg',
    schema: { user, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  secret: config.BETTER_AUTH_SECRET,
  baseURL: config.BETTER_AUTH_URL,
  trustedOrigins: config.BETTER_AUTH_TRUSTED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
})
