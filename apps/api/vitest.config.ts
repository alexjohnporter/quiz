import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    env: {
      // Required by the auth module (loadConfig enforces >=32 chars); used by
      // the integration tests. Real deployments set BETTER_AUTH_SECRET via .env.
      BETTER_AUTH_SECRET: 'test-only-better-auth-secret-0000000000000000000000000000',
    },
  },
})
