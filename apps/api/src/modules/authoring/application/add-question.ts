import type { QuestionDetail, QuestionInput } from '@quiz/shared'
import { AppError, type UseCase } from '../../../shared/application'
import { err, ok, type Result } from '../../../shared/domain'
import type { QuizRepository } from '../domain'
import { toQuestionDetail } from './mappers'

export type AddQuestionInput = {
  quizId: string
  actorId: string
  question: QuestionInput
}

export class AddQuestionToQuizUseCase implements UseCase<
  AddQuestionInput,
  Result<QuestionDetail, AppError>
> {
  constructor(private readonly quizzes: QuizRepository) {}

  async execute(input: AddQuestionInput): Promise<Result<QuestionDetail, AppError>> {
    const quiz = await this.quizzes.findById(input.quizId)
    if (!quiz) return err(new AppError('Quiz not found', 'NOT_FOUND', 404))
    if (quiz.ownerId !== input.actorId) return err(new AppError('Forbidden', 'FORBIDDEN', 403))

    const created = quiz.addQuestion(input.question)
    if (!created.ok) return err(new AppError(created.error.message, 'VALIDATION', 422))

    const saved = await this.quizzes.addQuestion(input.quizId, created.value)
    return ok(toQuestionDetail(saved))
  }
}
