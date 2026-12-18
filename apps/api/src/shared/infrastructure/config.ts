import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().default('postgres://quiz:quiz@localhost:5432/quiz'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  BETTER_AUTH_SECRET: z.string().default('dev-secret-change-me'),
  OPENAI_API_KEY: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(env)
}
