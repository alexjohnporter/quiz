# ADR-0001: Authoring writes rely on in-memory invariants (no DB-level concurrency enforcement)

- **Status:** Accepted
- **Date:** 2026-12-18
- **Context:** `apps/api/src/modules/authoring` (reference slice, M3)

## Context

`AddQuestionToQuizUseCase` and `AddOptionToQuestionUseCase` follow the same
read-modify-write pattern:

1. `QuizRepository.findById` loads the aggregate (questions + options) from
   Postgres.
2. The use case checks `quiz.ownerId === actorId` and locates the target
   question in memory.
3. The entity derives the next `position` from the in-memory array length and
   inserts via `QuizRepository.addQuestion` / `addOption`.

Two invariants are enforced **only in the domain layer**, against the
in-memory copy:

- **Position uniqueness** — `Question.addOption` assigns `position =
  this.options.length`; `Quiz.addQuestion` assigns `position =
  this.questions.length`.
- **Exactly one correct option** — `Question.addOption` rejects a second
  `isCorrect: true` option based on the in-memory options, but the database
  has no equivalent constraint.

The `option` and `question` tables have lookup indexes only
(`option_question_idx`, `question_quiz_idx`); there is no unique constraint on
`(question_id, position)` and no partial unique index enforcing a single
correct answer per question. Consequently, two concurrent requests targeting
the same quiz/question can both read length `N`, pass the in-memory checks,
and insert rows that violate these invariants (duplicate positions, two
correct options).

In practice the exposure is limited: a quiz has a single owner
(`ownerId`), the authoring API is behind `requireAuth`, and there is no
background or multi-editor writer yet. The realistic trigger is concurrent
requests from the same leader (e.g. double-submit, two tabs) or a future
automated writer (see Consequences).

## Decision

We accept in-memory enforcement of these invariants for the reference slice
and do **not** add database constraints now. The domain entities remain the
single source of truth for the rules, and `DrizzleQuizRepository` stays a
straightforward insert/update mapper.

This decision is revisited when a second, non-serialized writer to a quiz is
introduced (see Revisit triggers).

## Consequences

**Positive**

- Keeps the reference slice simple; no migration or constraint/error mapping
  beyond what M3 already ships.
- Matches the single-leader authoring model, where concurrent writes to the
  same quiz are rare.

**Negative**

- The database can silently hold invalid state (duplicate `position`, two
  correct options) if concurrent writes do occur.
- Duplicate positions make option/question ordering ambiguous on read
  (`orderBy: position` no longer yields a deterministic order).
- Correcting this later is a small migration but requires backfilling existing
  data.

## Revisit triggers

Re-evaluate when any of the following land:

- M5 AI generation or any background job that writes to the same quiz
  concurrently with the leader.
- Multi-editor collaboration on a single quiz.
- A reported duplicate-position or two-correct-option bug.

## Planned remediation

When revisited, enforce the invariants at the database level:

- `UNIQUE (question_id, position)` on `option` and `UNIQUE (quiz_id, position)`
  on `question`.
- A partial unique index on `option (question_id) WHERE is_correct = true`
  (Postgres) to guarantee a single correct answer per question.
- Map unique-violation errors (`23505`) to a `409 Conflict` result in the
  repository/use case instead of a generic `500`.
- Optionally renumber positions server-side on insert/delete to keep them
  contiguous and avoid gaps when questions/options are removed.

## Alternatives considered

| Option | Verdict |
| --- | --- |
| Add DB constraints now (unique indexes + partial unique index) | Rejected for the reference slice: migration + `23505` → `409` mapping is real work with no current writer to trigger it. |
| Optimistic concurrency via a `version`/`updatedAt` compare-and-set on `quiz` | Rejected: more moving parts than the single-owner use case justifies. |
| `SELECT … FOR UPDATE` row locks in the repository transaction | Does not replace constraints (still no DB-level invariant) and couples the repo to Postgres semantics; defer. |
| Serialize all authoring writes through a per-quiz mutex | Rejected: single-process assumption breaks under horizontal scaling and adds complexity without addressing the DB layer. |
