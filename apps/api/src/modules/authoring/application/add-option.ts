import type { OptionDetail, QuestionOptionInput } from '@quiz/shared'
import { AppError, type UseCase } from '../../../shared/application'
import { err, ok, type Result } from '../../../shared/domain'
import type { QuizRepository } from '../domain'
import { toOptionDetail } from './mappers'

export type AddOptionInput = {
  quizId: string
  questionId: string
  actorId: string
  option: QuestionOptionInput
}

export class AddOptionToQuestionUseCase implements UseCase<
  AddOptionInput,
  Result<OptionDetail, AppError>
> {
  constructor(private readonly quizzes: QuizRepository) {}

  async execute(input: AddOptionInput): Promise<Result<OptionDetail, AppError>> {
    const quiz = await this.quizzes.findById(input.quizId)
    if (!quiz) return err(new AppError('Quiz not found', 'NOT_FOUND', 404))
    if (quiz.ownerId !== input.actorId) return err(new AppError('Forbidden', 'FORBIDDEN', 403))

    const question = quiz.questions.find((q) => q.id === input.questionId)
    if (!question) return err(new AppError('Question not found', 'NOT_FOUND', 404))

    const created = question.addOption(input.option)
    if (!created.ok) return err(new AppError(created.error.message, 'VALIDATION', 422))

    const saved = await this.quizzes.addOption(input.quizId, input.questionId, created.value)
    return ok(toOptionDetail(saved))
  }
}
