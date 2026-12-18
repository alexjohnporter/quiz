import {
  AddOptionToQuestionUseCase,
  AddQuestionToQuizUseCase,
  CreateQuizUseCase,
} from '../../modules/authoring/application'
import { DrizzleQuizRepository } from '../../modules/authoring/infrastructure'
import { createAuthoringRouter } from '../../modules/authoring/presentation'
import { getDb } from '../../shared/infrastructure/db'

/**
 * Composition root — wire ports to adapters here.
 *
 * Populated across Milestones 3–6.
 */
export function createContainer() {
  const quizRepository = new DrizzleQuizRepository(getDb())
  const createQuiz = new CreateQuizUseCase(quizRepository)
  const addQuestion = new AddQuestionToQuizUseCase(quizRepository)
  const addOption = new AddOptionToQuestionUseCase(quizRepository)
  const authoringRouter = createAuthoringRouter({ createQuiz, addQuestion, addOption })

  return { quizRepository, createQuiz, addQuestion, addOption, authoringRouter }
}
