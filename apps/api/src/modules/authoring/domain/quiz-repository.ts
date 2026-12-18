import type { Option } from './option'
import type { Question } from './question'
import type { Quiz } from './quiz'

export interface QuizRepository {
  save(quiz: Quiz): Promise<Quiz>
  findById(id: string): Promise<Quiz | null>
  addQuestion(quizId: string, question: Question): Promise<Question>
  addOption(quizId: string, questionId: string, option: Option): Promise<Option>
}
