import type { QuizDetail, QuizInput } from '@quiz/shared'
import { AppError, type UseCase } from '../../../shared/application'
import { err, ok, type Result } from '../../../shared/domain'
import { logger } from '../../../shared/infrastructure/logger'
import { Quiz, type QuizCreatedEvent, type QuizRepository } from '../domain'
import { toQuizDetail } from './mappers'

export type CreateQuizInput = QuizInput & { ownerId: string }

export class CreateQuizUseCase implements UseCase<CreateQuizInput, Result<QuizDetail, AppError>> {
  constructor(private readonly quizzes: QuizRepository) {}

  async execute(input: CreateQuizInput): Promise<Result<QuizDetail, AppError>> {
    const created = Quiz.create(input)
    if (!created.ok) return err(new AppError(created.error.message, 'VALIDATION', 422))

    const saved = await this.quizzes.save(created.value)

    const event: QuizCreatedEvent = {
      eventName: 'quiz_created',
      quizId: saved.id,
      occurredAt: new Date(),
      actorId: input.ownerId,
    }
    logger.info('quiz_created', event)

    return ok(toQuizDetail(saved))
  }
}
