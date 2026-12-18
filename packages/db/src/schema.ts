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

export const quizStatusEnum = pgEnum('quiz_status', ['draft', 'published'])
export const questionTypeEnum = pgEnum('question_type', ['multiple_choice', 'true_false'])

// NOTE: `ownerId` references the BetterAuth `user` table (added in Milestone 4).
// BetterAuth stores user ids as text; we keep the column as text until that link lands.
export const quizzes = pgTable(
  'quizzes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    status: quizStatusEnum('status').notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('quizzes_owner_idx').on(table.ownerId)],
)

export const questions = pgTable(
  'questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quizId: uuid('quiz_id')
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    type: questionTypeEnum('type').notNull(),
    prompt: text('prompt').notNull(),
    durationMs: integer('duration_ms').notNull().default(20000),
    position: integer('position').notNull(),
  },
  (table) => [index('questions_quiz_idx').on(table.quizId)],
)

export const options = pgTable(
  'options',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    isCorrect: boolean('is_correct').notNull().default(false),
    position: integer('position').notNull(),
  },
  (table) => [index('options_question_idx').on(table.questionId)],
)

export const gameSummaries = pgTable('game_summaries', {
  id: uuid('id').primaryKey().defaultRandom(),
  quizId: uuid('quiz_id')
    .notNull()
    .references(() => quizzes.id, { onDelete: 'cascade' }),
  roomCode: text('room_code').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
  playerCount: integer('player_count').notNull(),
  scores: jsonb('scores').notNull(),
})
