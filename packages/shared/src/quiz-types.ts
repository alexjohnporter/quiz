export const QUESTION_TYPES = ['multiple_choice', 'true_false'] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

export type QuizStatus = 'draft' | 'published'

export interface QuestionOptionInput {
  text: string
  isCorrect: boolean
}

export interface QuestionInput {
  type: QuestionType
  prompt: string
  durationMs: number
  options: QuestionOptionInput[]
}

export interface QuizInput {
  title: string
  description: string
  questions: QuestionInput[]
}

export interface QuizSummary {
  id: string
  title: string
  description: string
  status: QuizStatus
  questionCount: number
  createdAt: string
  updatedAt: string
}
