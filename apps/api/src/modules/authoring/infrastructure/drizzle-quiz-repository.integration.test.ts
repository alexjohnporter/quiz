import { randomUUID } from 'node:crypto'
import { eq, question as questionTable, user as userTable } from '@quiz/db'
import type { QuestionInput } from '@quiz/shared'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '../../../shared/infrastructure/db'
import { Question } from '../domain/question'
import { Quiz } from '../domain/quiz'
import { DrizzleQuizRepository } from './drizzle-quiz-repository'

const db = getDb()
const ownerId = randomUUID()
const email = `${ownerId}@integration.test`

beforeAll(async () => {
  await db
    .insert(userTable)
    .values({ id: ownerId, name: 'Integration', email, emailVerified: false })
})

afterAll(async () => {
  // quiz.ownerId cascades, so deleting the user cleans quiz/question/option.
  await db.delete(userTable).where(eq(userTable.id, ownerId))
})

const choiceQuestion: QuestionInput = {
  type: 'multiple_choice',
  prompt: 'Capital of France?',
  options: [
    { text: 'Paris', isCorrect: true },
    { text: 'London', isCorrect: false },
    { text: 'Berlin', isCorrect: false },
    { text: 'Madrid', isCorrect: false },
  ],
}

const pictureQuestion: QuestionInput = {
  type: 'picture_round',
  prompt: 'What is shown?',
  imageUrl: 'https://example.com/img.png',
  options: [
    { text: 'A cat', isCorrect: true },
    { text: 'A dog', isCorrect: false },
    { text: 'A bird', isCorrect: false },
    { text: 'A fish', isCorrect: false },
  ],
}

describe('DrizzleQuizRepository', () => {
  it('persists and reloads a quiz including the payload jsonb round-trip', async () => {
    const repo = new DrizzleQuizRepository(db)
    const created = Quiz.create({
      ownerId,
      title: 'Integration',
      description: 'desc',
      questions: [choiceQuestion, pictureQuestion],
    })
    if (!created.ok) throw new Error(`fixture invalid: ${created.error.message}`)

    const saved = await repo.save(created.value)
    expect(saved.id).toBeTruthy()

    const loaded = await repo.findById(saved.id)
    expect(loaded).not.toBeNull()
    if (!loaded) return

    expect(loaded.title).toBe('Integration')
    expect(loaded.questions).toHaveLength(2)

    const picture = loaded.questions.find((q) => q.type === 'picture_round')
    expect(picture?.imageUrl).toBe('https://example.com/img.png')
    expect(picture?.audioUrl).toBeNull()

    const choice = loaded.questions.find((q) => q.type === 'multiple_choice')
    expect(choice?.imageUrl).toBeNull()
    expect(choice?.options).toHaveLength(4)

    if (!picture) return
    const row = await db.query.question.findFirst({ where: eq(questionTable.id, picture.id) })
    expect(row?.payload).toEqual({ imageUrl: 'https://example.com/img.png' })
  })

  it('adds a question and an option to an existing quiz', async () => {
    const repo = new DrizzleQuizRepository(db)
    const created = Quiz.create({
      ownerId,
      title: 'Add',
      description: '',
      questions: [choiceQuestion],
    })
    if (!created.ok) throw new Error('fixture invalid')
    const saved = await repo.save(created.value)

    const extra = Question.create(
      {
        type: 'true_false',
        prompt: 'Is the sky blue?',
        options: [
          { text: 'Yes', isCorrect: true },
          { text: 'No', isCorrect: false },
        ],
      },
      1,
    )
    if (!extra.ok) throw new Error('fixture invalid')

    const addedQuestion = await repo.addQuestion(saved.id, extra.value)

    const withQuestion = await repo.findById(saved.id)
    expect(withQuestion?.questions).toHaveLength(2)

    const addedOption = extra.value.addOption({ text: 'Maybe', isCorrect: false })
    if (!addedOption.ok) throw new Error('fixture invalid')
    await repo.addOption(saved.id, addedQuestion.id, addedOption.value)

    const withOption = await repo.findById(saved.id)
    const question = withOption?.questions.find((q) => q.id === addedQuestion.id)
    expect(question?.options).toHaveLength(3)
  })
})
