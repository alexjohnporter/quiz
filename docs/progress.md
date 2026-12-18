# Progress Tracker

Tick milestones off as they complete. Details in [`plan.md`](./plan.md#9-milestones).

## Milestones

- [x] **M1 — Scaffold**
  monorepo (pnpm + Turborepo), TS/ESLint/Prettier, Docker Compose, `apps/web`, `apps/api`, `packages/shared`, `packages/db`.
  _Verified: `pnpm install` + `pnpm typecheck` + `pnpm lint` + web `vite build` + API smoke test all pass._

- [x] **M2 — Drizzle schema**
  BetterAuth core (`user`/`session`/`account`/`verification`) + `quiz`/`question`/`option`/`game_summary`
  (singular tables), `question.payload` jsonb seam, first migration (`drizzle/0000_flowery_shriek.sql`).
  _Verified: `pnpm typecheck` + `pnpm lint` green; migration generated._

- [x] **M3 — Reference slice**
  `CreateQuiz` + `AddQuestionToQuiz` + `AddOptionToQuestion` end-to-end in `authoring`
  (entities → `QuizRepository` port → use cases → `DrizzleQuizRepository` + `payload` jsonb↔entity
  mapper → Hono routes → DI). zod schemas in `@quiz/shared`; Vitest unit + integration tests.
  _Verified: `pnpm typecheck` + `pnpm lint` + `pnpm test:unit` (15) + `pnpm test:integration` (4) green._

- [x] **M4 — Auth**
  BetterAuth in Hono (`@better-auth/drizzle-adapter` on the M2 schema), email/password,
  `requireAuth` middleware, session cookie. Authoring routes sit behind `requireAuth`.
  _Verified: HTTP integration test — sign-up → session cookie → `POST /quizzes` → 201; no session → 401._

- [ ] **M5 — AI generation**
  `LLMProvider` port + OpenAI adapter; input moderation + structured output; draft review.

- [ ] **M6 — Engine**
  Redis room state machine, WS server, join/lock, atomic answer locking, scoring, reveal + podium.

---

_Last updated: 2026-12-18_
