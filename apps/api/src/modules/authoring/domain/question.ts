import { randomUUID } from 'node:crypto'
import {
  DEFAULT_QUESTION_DURATION_MS,
  type QuestionInput,
  type QuestionOptionInput,
  type QuestionType,
} from '@quiz/shared'
import { err, ok, type Result } from '../../../shared/domain'
import { Option } from './option'
import { QuizValidationError } from './quiz-validation-error'

export class Question {
  constructor(
    public readonly id: string,
    public readonly type: QuestionType,
    public readonly prompt: string,
    public readonly durationMs: number,
    public readonly position: number,
    public readonly imageUrl: string | null,
    public readonly audioUrl: string | null,
    public readonly options: Option[],
  ) {}

  static create(input: QuestionInput, position: number): Result<Question, QuizValidationError> {
    const issues: string[] = []

    const prompt = input.prompt.trim()
    if (!prompt) issues.push('prompt must not be empty')

    const durationMs = input.durationMs ?? DEFAULT_QUESTION_DURATION_MS
    if (!Number.isInteger(durationMs) || durationMs <= 0) {
      issues.push('durationMs must be a positive integer')
    }

    let imageUrl: string | null = null
    let audioUrl: string | null = null
    if (input.type === 'picture_round') {
      if (!input.imageUrl.trim()) issues.push('picture_round requires a non-empty imageUrl')
      else imageUrl = input.imageUrl
    } else if (input.type === 'music_round') {
      if (!input.audioUrl.trim()) issues.push('music_round requires a non-empty audioUrl')
      else audioUrl = input.audioUrl
    }

    const options = input.options.map((o, index) => Option.create(o.text, o.isCorrect, index))
    if (options.length < 2) issues.push('a question requires at least 2 options')
    const correctCount = options.filter((o) => o.isCorrect).length
    if (correctCount !== 1) issues.push('a question requires exactly one correct option')

    if (issues.length > 0) return err(new QuizValidationError(issues))

    return ok(
      new Question(
        randomUUID(),
        input.type,
        prompt,
        durationMs,
        position,
        imageUrl,
        audioUrl,
        options,
      ),
    )
  }

  addOption(input: QuestionOptionInput): Result<Option, QuizValidationError> {
    if (!input.text.trim()) return err(new QuizValidationError(['option text must not be empty']))
    if (input.isCorrect && this.options.some((o) => o.isCorrect)) {
      return err(new QuizValidationError(['a question cannot have two correct options']))
    }
    return ok(Option.create(input.text.trim(), input.isCorrect, this.options.length))
  }
}
