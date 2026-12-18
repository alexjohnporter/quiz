import type { QuestionInput } from '@quiz/shared'
import { describe, expect, it } from 'vitest'
import { Question } from './question'
import { Quiz } from './quiz'

const multipleChoiceQuestion: QuestionInput = {
  type: 'multiple_choice',
  prompt: 'Capital of France?',
  options: [
    { text: 'Paris', isCorrect: true },
    { text: 'London', isCorrect: false },
    { text: 'Berlin', isCorrect: false },
    { text: 'Madrid', isCorrect: false },
  ],
}

describe('Quiz.create', () => {
  it('creates a draft quiz with generated ids and ordered questions/options', () => {
    const result = Quiz.create({
      ownerId: 'user-1',
      title: 'Capitals',
      description: '',
      questions: [multipleChoiceQuestion],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.value.status).toBe('draft')
    expect(result.value.id).toBeTruthy()
    expect(result.value.questions).toHaveLength(1)

    const question = result.value.questions[0]
    expect(question?.position).toBe(0)
    expect(question?.options.map((o) => o.position)).toEqual([0, 1, 2, 3])
    expect(question?.options[0]?.id).toBeTruthy()
  })

  it('applies the default duration when none is provided', () => {
    const result = Quiz.create({
      ownerId: 'user-1',
      title: 'T',
      description: '',
      questions: [multipleChoiceQuestion],
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.questions[0]?.durationMs).toBe(20000)
  })

  it('rejects an empty title', () => {
    const result = Quiz.create({
      ownerId: 'user-1',
      title: '   ',
      description: '',
      questions: [multipleChoiceQuestion],
    })
    expect(result.ok).toBe(false)
  })

  it('rejects a quiz with no questions', () => {
    const result = Quiz.create({ ownerId: 'user-1', title: 'T', description: '', questions: [] })
    expect(result.ok).toBe(false)
  })

  it('rejects a question with no correct option', () => {
    const result = Quiz.create({
      ownerId: 'user-1',
      title: 'T',
      description: '',
      questions: [
        {
          type: 'true_false',
          prompt: 'Is the sky blue?',
          options: [
            { text: 'Yes', isCorrect: false },
            { text: 'No', isCorrect: false },
          ],
        },
      ],
    })
    expect(result.ok).toBe(false)
  })
})

describe('Quiz.addQuestion', () => {
  it('assigns the next position', () => {
    const quiz = Quiz.create({
      ownerId: 'user-1',
      title: 'T',
      description: '',
      questions: [multipleChoiceQuestion],
    })
    expect(quiz.ok).toBe(true)
    if (!quiz.ok) return

    const added = quiz.value.addQuestion(multipleChoiceQuestion)
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.value.position).toBe(1)
  })
})

describe('Question.create', () => {
  it('rejects a picture_round without an imageUrl', () => {
    const result = Question.create(
      {
        type: 'picture_round',
        prompt: 'What is shown?',
        imageUrl: '',
        options: multipleChoiceQuestion.options,
      },
      0,
    )
    expect(result.ok).toBe(false)
  })

  it('stores imageUrl for a picture_round and nulls audioUrl', () => {
    const result = Question.create(
      {
        type: 'picture_round',
        prompt: 'What is shown?',
        imageUrl: 'https://example.com/img.png',
        options: multipleChoiceQuestion.options,
      },
      0,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.imageUrl).toBe('https://example.com/img.png')
    expect(result.value.audioUrl).toBeNull()
  })
})

describe('Question.addOption', () => {
  it('rejects a second correct option', () => {
    const created = Question.create(multipleChoiceQuestion, 0)
    expect(created.ok).toBe(true)
    if (!created.ok) return

    const result = created.value.addOption({ text: 'Rome', isCorrect: true })
    expect(result.ok).toBe(false)
  })

  it('accepts an incorrect option at the next position', () => {
    const created = Question.create(multipleChoiceQuestion, 0)
    expect(created.ok).toBe(true)
    if (!created.ok) return

    const result = created.value.addOption({ text: 'Rome', isCorrect: false })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.position).toBe(4)
  })
})
