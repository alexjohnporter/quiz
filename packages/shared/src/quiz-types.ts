export const QUESTION_TYPES = [
  'multiple_choice',
  'true_false',
  'picture_round',
  'music_round',
] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

export type QuizStatus = 'draft' | 'published'

export interface QuestionOptionInput {
  text: string
  isCorrect: boolean
}

interface QuestionInputBase {
  prompt: string
  durationMs: number
}

/**
 * Discriminated union keyed on `type`. Future rounds (e.g. `free_text`) add an
 * arm here — no breaking change to existing consumers.
 */
export type QuestionInput =
  | (QuestionInputBase & { type: 'multiple_choice' | 'true_false'; options: QuestionOptionInput[] })
  | (QuestionInputBase & {
      type: 'picture_round'
      imageUrl: string
      options: QuestionOptionInput[]
    })
  | (QuestionInputBase & { type: 'music_round'; audioUrl: string; options: QuestionOptionInput[] })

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
