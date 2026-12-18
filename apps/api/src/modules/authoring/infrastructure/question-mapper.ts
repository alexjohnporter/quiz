import type { QuestionType } from '@quiz/shared'
import type { Question } from '../domain/question'

export type QuestionPayloadJson = { imageUrl: string } | { audioUrl: string } | null

/** Map a question's typed media to the `payload` jsonb column. */
export function payloadToJsonb(question: Question): QuestionPayloadJson {
  if (question.type === 'picture_round' && question.imageUrl) {
    return { imageUrl: question.imageUrl }
  }
  if (question.type === 'music_round' && question.audioUrl) {
    return { audioUrl: question.audioUrl }
  }
  return null
}

export interface QuestionMedia {
  imageUrl: string | null
  audioUrl: string | null
}

/** Read the `payload` jsonb back into typed media, guarding against malformed rows. */
export function jsonbToPayload(type: QuestionType, payload: unknown): QuestionMedia {
  if (type === 'picture_round') {
    const imageUrl =
      isRecord(payload) && typeof payload.imageUrl === 'string' ? payload.imageUrl : null
    return { imageUrl, audioUrl: null }
  }
  if (type === 'music_round') {
    const audioUrl =
      isRecord(payload) && typeof payload.audioUrl === 'string' ? payload.audioUrl : null
    return { imageUrl: null, audioUrl }
  }
  return { imageUrl: null, audioUrl: null }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
