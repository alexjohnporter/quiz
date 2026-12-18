import { Hono } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { optionInputSchema, questionInputSchema, quizInputSchema, type ApiEnv } from '@quiz/shared'
import type {
  AddOptionToQuestionUseCase,
  AddQuestionToQuizUseCase,
  CreateQuizUseCase,
} from '../application'

export interface AuthoringDeps {
  createQuiz: CreateQuizUseCase
  addQuestion: AddQuestionToQuizUseCase
  addOption: AddOptionToQuestionUseCase
}

export function createAuthoringRouter(deps: AuthoringDeps): Hono<ApiEnv> {
  const router = new Hono<ApiEnv>()

  router.post('/', async (c) => {
    const body = await c.req.json()
    const parsed = quizInputSchema.safeParse(body)
    if (!parsed.success) return c.json({ error: 'Invalid request' }, 400)

    const user = c.get('user')
    const result = await deps.createQuiz.execute({ ...parsed.data, ownerId: user.id })
    if (!result.ok)
      return c.json(
        { error: result.error.message },
        result.error.statusCode as ContentfulStatusCode,
      )
    return c.json(result.value, 201)
  })

  router.post('/:quizId/questions', async (c) => {
    const quizId = c.req.param('quizId')
    const body = await c.req.json()
    const parsed = questionInputSchema.safeParse(body)
    if (!parsed.success) return c.json({ error: 'Invalid request' }, 400)

    const user = c.get('user')
    const result = await deps.addQuestion.execute({
      quizId,
      actorId: user.id,
      question: parsed.data,
    })
    if (!result.ok)
      return c.json(
        { error: result.error.message },
        result.error.statusCode as ContentfulStatusCode,
      )
    return c.json(result.value, 201)
  })

  router.post('/:quizId/questions/:questionId/options', async (c) => {
    const quizId = c.req.param('quizId')
    const questionId = c.req.param('questionId')
    const body = await c.req.json()
    const parsed = optionInputSchema.safeParse(body)
    if (!parsed.success) return c.json({ error: 'Invalid request' }, 400)

    const user = c.get('user')
    const result = await deps.addOption.execute({
      quizId,
      questionId,
      actorId: user.id,
      option: parsed.data,
    })
    if (!result.ok)
      return c.json(
        { error: result.error.message },
        result.error.statusCode as ContentfulStatusCode,
      )
    return c.json(result.value, 201)
  })

  return router
}
