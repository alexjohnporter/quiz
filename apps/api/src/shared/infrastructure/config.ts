import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().default('postgres://quiz:quiz@localhost:5432/quiz'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32)
    .default('f15e9db54feb0c6c9b7ad0dc3d3faa49f6fdbb6ba084e7352ee59c3dcca77e20'),
  BETTER_AUTH_URL: z.string().default('http://localhost:3001'),
  OPENAI_API_KEY: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(env)
}
