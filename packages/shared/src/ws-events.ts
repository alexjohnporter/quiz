export type GameState =
  | 'lobby'
  | 'question_active'
  | 'answer_reveal'
  | 'final_podium'

// Server -> client
export type WsServerEvent =
  | { type: 'room_state'; roomCode: string; state: GameState; questionIndex: number }
  | { type: 'question_started'; questionIndex: number; endsAt: number; questionCount: number }
  | { type: 'player_joined'; playerId: string; name: string; flag: string | null }
  | { type: 'answer_result'; correct: boolean; score: number; rank: number }
  | { type: 'answer_reveal'; results: Record<string, unknown> }
  | { type: 'final_podium'; podium: unknown }
  | { type: 'error'; message: string }

// Client -> server
export type WsClientEvent =
  | { type: 'join'; name: string; token?: string }
  | { type: 'submit_answer'; questionIndex: number; optionId: string }
  | { type: 'skip_question' }
  | { type: 'end_game' }
