import type { QuestionInput, QuizInput } from '@quiz/shared'
import { describe, expect, it, vi } from 'vitest'
import { Quiz } from '../domain'
import type { Option, Question, QuizRepository } from '../domain'
import { AddOptionToQuestionUseCase } from './add-option'
import { AddQuestionToQuizUseCase } from './add-question'
import { CreateQuizUseCase } from './create-quiz'

const validQuestion: QuestionInput = {
  type: 'multiple_choice',
  prompt: 'Capital of France?',
  options: [
    { text: 'Paris', isCorrect: true },
    { text: 'London', isCorrect: false },
    { text: 'Berlin', isCorrect: false },
    { text: 'Madrid', isCorrect: false },
  ],
}

const validQuizInput: QuizInput = { title: 'Capitals', description: '', questions: [validQuestion] }

function fakeRepository(): QuizRepository {
  return {
    save: vi.fn(async (quiz: Quiz) => quiz),
    findById: vi.fn(async () => null),
    addQuestion: vi.fn(async (_quizId: string, question: Question) => question),
    addOption: vi.fn(async (_quizId: string, _questionId: string, option: Option) => option),
  }
}

describe('CreateQuizUseCase', () => {
  it('saves a valid quiz and returns a detail DTO', async () => {
    const repo = fakeRepository()
    const useCase = new CreateQuizUseCase(repo)
    const result = await useCase.execute({ ...validQuizInput, ownerId: 'user-1' })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(repo.save).toHaveBeenCalledOnce()
    expect(result.value.id).toBeTruthy()
    expect(result.value.questions[0]?.options).toHaveLength(4)
    expect(result.value.createdAt).toBeTypeOf('string')
  })

  it('returns a 422 error for invalid input without saving', async () => {
    const repo = fakeRepository()
    const useCase = new CreateQuizUseCase(repo)
    const result = await useCase.execute({
      ownerId: 'user-1',
      title: '',
      description: '',
      questions: [],
    })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.statusCode).toBe(422)
    expect(repo.save).not.toHaveBeenCalled()
  })
})

describe('AddQuestionToQuizUseCase', () => {
  it('returns 404 when the quiz does not exist', async () => {
    const repo = fakeRepository()
    const useCase = new AddQuestionToQuizUseCase(repo)
    const result = await useCase.execute({
      quizId: 'missing',
      actorId: 'user-1',
      question: validQuestion,
    })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.statusCode).toBe(404)
  })

  it('returns 403 when the actor is not the owner', async () => {
    const repo = fakeRepository()
    repo.findById = vi.fn(async () => {
      const created = Quiz.create({
        ownerId: 'owner',
        title: 'T',
        description: '',
        questions: [validQuestion],
      })
      if (!created.ok) throw new Error('fixture invalid')
      return created.value
    })

    const useCase = new AddQuestionToQuizUseCase(repo)
    const result = await useCase.execute({
      quizId: 'q',
      actorId: 'intruder',
      question: validQuestion,
    })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.statusCode).toBe(403)
  })
})

describe('AddOptionToQuestionUseCase', () => {
  it('returns 404 when the question does not exist in the quiz', async () => {
    const repo = fakeRepository()
    repo.findById = vi.fn(async () => {
      const created = Quiz.create({
        ownerId: 'owner',
        title: 'T',
        description: '',
        questions: [validQuestion],
      })
      if (!created.ok) throw new Error('fixture invalid')
      return created.value
    })

    const useCase = new AddOptionToQuestionUseCase(repo)
    const result = await useCase.execute({
      quizId: 'q',
      questionId: 'missing',
      actorId: 'owner',
      option: { text: 'Rome', isCorrect: false },
    })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.statusCode).toBe(404)
  })
})
