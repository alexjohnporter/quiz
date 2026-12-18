import { randomUUID } from 'node:crypto'
import type { QuestionInput, QuizInput, QuizStatus } from '@quiz/shared'
import { Entity, err, ok, type Result } from '../../../shared/domain'
import { Question } from './question'
import { QuizValidationError } from './quiz-validation-error'

export class Quiz extends Entity<string> {
  constructor(
    id: string,
    public readonly ownerId: string,
    public readonly title: string,
    public readonly description: string,
    public readonly status: QuizStatus,
    public readonly questions: Question[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {
    super(id)
  }

  static create(input: QuizInput & { ownerId: string }): Result<Quiz, QuizValidationError> {
    const title = input.title.trim()
    if (!title) return err(new QuizValidationError(['title must not be empty']))
    if (input.questions.length === 0) {
      return err(new QuizValidationError(['a quiz requires at least one question']))
    }

    const questions: Question[] = []
    for (const [index, questionInput] of input.questions.entries()) {
      const question = Question.create(questionInput, index)
      if (!question.ok) return err(question.error)
      questions.push(question.value)
    }

    const now = new Date()
    return ok(
      new Quiz(
        randomUUID(),
        input.ownerId,
        title,
        input.description.trim(),
        'draft',
        questions,
        now,
        now,
      ),
    )
  }

  addQuestion(input: QuestionInput): Result<Question, QuizValidationError> {
    return Question.create(input, this.questions.length)
  }
}
