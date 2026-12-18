import { randomUUID } from 'node:crypto'
import { eq, user as userTable } from '@quiz/db'
import { afterAll, describe, expect, it } from 'vitest'
import { getDb } from '../shared/infrastructure/db'
import { createApp } from './server/app'

const db = getDb()
const email = `${randomUUID()}@auth.test`
const password = 'supersecret123'

const baseUrl = 'http://localhost:3001'

function request(path: string, method: string, body?: unknown, cookie?: string): Request {
  return new Request(`${baseUrl}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

const validQuiz = {
  title: 'Auth Quiz',
  description: '',
  questions: [
    {
      type: 'multiple_choice',
      prompt: 'Capital of France?',
      options: [
        { text: 'Paris', isCorrect: true },
        { text: 'London', isCorrect: false },
        { text: 'Berlin', isCorrect: false },
        { text: 'Madrid', isCorrect: false },
      ],
    },
  ],
}

describe('auth + CreateQuiz (HTTP)', () => {
  it('signs up, then creates a quiz behind requireAuth', async () => {
    const app = createApp()

    const signup = await app.fetch(
      request('/api/auth/sign-up/email', 'POST', { name: 'Test', email, password }),
    )
    expect(signup.status).toBe(200)
    const cookie = signup.headers.get('set-cookie')
    if (!cookie) throw new Error('expected a session cookie')

    const create = await app.fetch(request('/quizzes', 'POST', validQuiz, cookie))
    expect(create.status).toBe(201)
    const body = (await create.json()) as { id: string; questions: unknown[] }
    expect(body.id).toBeTruthy()
    expect(body.questions).toHaveLength(1)
  })

  it('rejects quiz creation without a session', async () => {
    const app = createApp()
    const create = await app.fetch(request('/quizzes', 'POST', validQuiz))
    expect(create.status).toBe(401)
  })
})

afterAll(async () => {
  // session/account/quiz all cascade from user.
  await db.delete(userTable).where(eq(userTable.email, email))
})
