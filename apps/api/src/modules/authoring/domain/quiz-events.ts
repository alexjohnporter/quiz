import type { DomainEvent } from '../../../shared/domain'

export interface QuizCreatedEvent extends DomainEvent {
  readonly eventName: 'quiz_created'
  readonly quizId: string
}
