export const MIN_SCORE = 500
export const MAX_SCORE = 1000

/**
 * Correct answers score 500–1000, decaying linearly with the time remaining
 * before `endsAt`. Incorrect or unanswered is 0 (handled by the caller).
 */
export function calculateScore(endsAt: number, submittedAt: number, durationMs: number): number {
  const remaining = Math.max(0, endsAt - submittedAt)
  const fraction = durationMs > 0 ? remaining / durationMs : 0
  return MIN_SCORE + Math.floor(500 * fraction)
}
