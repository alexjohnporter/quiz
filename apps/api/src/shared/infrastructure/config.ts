import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'

/**
 * Load a local `.env` (gitignored; template in `.env.example`) before parsing.
 * Walk up from the working directory so it works whether the process is
 * launched from the repo root or from `apps/api` (via turbo/vitest).
 * `process.loadEnvFile` does not overwrite variables already present in
 * `process.env`, so an explicit environment still wins over `.env`.
 */
function loadDotEnv(start = process.cwd()): void {
  let dir = start
  for (;;) {
    const envPath = join(dir, '.env')
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath)
      return
    }
    const parent = dirname(dir)
    if (parent === dir) return
    dir = parent
  }
}
loadDotEnv()

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().default('postgres://quiz:quiz@localhost:5432/quiz'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters (generate one: openssl rand -hex 32)'),
  BETTER_AUTH_URL: z.string().default('http://localhost:3001'),
  // Comma-separated list of allowed cross-origin frontends (BetterAuth trustedOrigins).
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().default('http://localhost:3000'),
  OPENAI_API_KEY: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(env)
}
