import { z } from 'zod'

/**
 * Wire-input schemas. These validate *structure* (right fields, right types,
 * non-empty strings, valid enums, at least 2 options). Business invariants
 * (e.g. "exactly one correct option") are enforced by the domain entities, not
 * here — see CODING_STANDARDS.md §5.
 */
export const optionInputSchema = z.object({
  text: z.string().min(1).max(500),
  isCorrect: z.boolean(),
})

const questionBase = z.object({
  prompt: z.string().min(1).max(2000),
  durationMs: z.number().int().positive().optional(),
})

export const questionInputSchema = z.discriminatedUnion('type', [
  questionBase.extend({
    type: z.literal('multiple_choice'),
    options: z.array(optionInputSchema).min(2),
  }),
  questionBase.extend({
    type: z.literal('true_false'),
    options: z.array(optionInputSchema).min(2),
  }),
  questionBase.extend({
    type: z.literal('picture_round'),
    imageUrl: z.string().min(1),
    options: z.array(optionInputSchema).min(2),
  }),
  questionBase.extend({
    type: z.literal('music_round'),
    audioUrl: z.string().min(1),
    options: z.array(optionInputSchema).min(2),
  }),
])

export const quizInputSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).default(''),
  questions: z.array(questionInputSchema).min(1),
})
