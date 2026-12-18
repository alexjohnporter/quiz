import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth-schema'

export const quizStatusEnum = pgEnum('quiz_status', ['draft', 'published'])
export const questionTypeEnum = pgEnum('question_type', [
  'multiple_choice',
  'true_false',
  'picture_round',
  'music_round',
])

export const quiz = pgTable(
  'quiz',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    status: quizStatusEnum('status').notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('quiz_owner_idx').on(table.ownerId)],
)

export const question = pgTable(
  'question',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quizId: uuid('quiz_id')
      .notNull()
      .references(() => quiz.id, { onDelete: 'cascade' }),
    type: questionTypeEnum('type').notNull(),
    prompt: text('prompt').notNull(),
    // Type-specific data. `null` for multiple_choice/true_false; `{ imageUrl }`
    // for picture_round, `{ audioUrl }` for music_round, and (future) `{ acceptedAnswers }`
    // for free_text. Validated by the Question entity, not the DB.
    payload: jsonb('payload'),
    durationMs: integer('duration_ms').notNull().default(20000),
    position: integer('position').notNull(),
  },
  (table) => [index('question_quiz_idx').on(table.quizId)],
)

export const option = pgTable(
  'option',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => question.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    isCorrect: boolean('is_correct').notNull().default(false),
    position: integer('position').notNull(),
  },
  (table) => [index('option_question_idx').on(table.questionId)],
)

export const gameSummary = pgTable('game_summary', {
  id: uuid('id').primaryKey().defaultRandom(),
  quizId: uuid('quiz_id')
    .notNull()
    .references(() => quiz.id, { onDelete: 'cascade' }),
  roomCode: text('room_code').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
  playerCount: integer('player_count').notNull(),
  scores: jsonb('scores').notNull(),
})
