export const QUESTION_TYPES = [
  'multiple_choice',
  'true_false',
  'picture_round',
  'music_round',
] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

export type QuizStatus = 'draft' | 'published'

export const DEFAULT_QUESTION_DURATION_MS = 20000

/** The authenticated user shape exposed to the presentation layer via middleware. */
export interface SessionUser {
  id: string
  email: string
  name: string
}

/** Hono request `Variables` carried by the `requireAuth` middleware. */
export interface ApiEnv {
  Variables: {
    user: SessionUser
  }
}

export interface QuestionOptionInput {
  text: string
  isCorrect: boolean
}

interface QuestionInputBase {
  prompt: string
  durationMs?: number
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

// ---- Read DTOs (API responses) ----

export interface OptionDetail {
  id: string
  text: string
  isCorrect: boolean
  position: number
}

export interface QuestionDetail {
  id: string
  type: QuestionType
  prompt: string
  durationMs: number
  position: number
  imageUrl: string | null
  audioUrl: string | null
  options: OptionDetail[]
}

export interface QuizDetail {
  id: string
  ownerId: string
  title: string
  description: string
  status: QuizStatus
  questions: QuestionDetail[]
  createdAt: string
  updatedAt: string
}
