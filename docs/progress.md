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

- [ ] **M3 — Reference slice**
  `CreateQuiz` end-to-end in `authoring` (entity → repo port → use case → Drizzle repo → route → DI).

- [ ] **M4 — Auth**
  BetterAuth in Hono (email/password), `requireAuth` middleware, session cookie.

- [ ] **M5 — AI generation**
  `LLMProvider` port + OpenAI adapter; input moderation + structured output; draft review.

- [ ] **M6 — Engine**
  Redis room state machine, WS server, join/lock, atomic answer locking, scoring, reveal + podium.

---

_Last updated: 2026-12-18_
