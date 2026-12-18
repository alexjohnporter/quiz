# Real-Time Quiz App — Implementation Plan

> **Status:** M1–M4 complete (scaffold, schema, reference slice + question/option creation, auth). Remaining: M5 AI generation, M6 engine.
> **Target directory:** `/home/alex/sites/quiz-app`
> **Related:** `quiz-app-spec-v1.1.md` (full product spec, same plan folder)

---

## 1. Product Summary

A real-time multiplayer quiz app. **Leaders** (authenticated) create quizzes manually or via AI and launch synchronized live rooms. **Players** (anonymous, no sign-up) join via a 6-character code, QR, or direct link. The live game loop is **server-authoritative and autonomous** — it runs to completion even if the leader disconnects, enabling future scheduled auto-quizzes.

---

## 2. Locked Decisions

| Decision | Choice |
|---|---|
| **Auth placement** | **BetterAuth in the Hono API** — single source of truth shared by the web app and a future iOS client |
| **Auth mode** | Email + password (v1), OAuth (Google/GitHub) as fast-follow |
| **AI generation** | Pluggable `LLMProvider` port, default **OpenAI** adapter |
| **Deployment** | **Self-hosted Docker** (Hono + PostgreSQL + Redis); Cloudflare as CDN/edge only (TLS, static assets, `CF-IPCountry`) |
| **Package manager** | **pnpm workspaces** |
| **Orchestration** | **Turborepo** |
| **Runtime** | Node 22 LTS, TypeScript `strict: true` |
| **Bounded contexts** | **Two**: `authoring` + `engine`. Auth and shared are cross-cutting, *not* contexts |

---

## 3. Monorepo Layout

```text
quiz-app/
├── apps/
│   ├── web/                          # TanStack Start (frontend)
│   │   └── src/
│   │       ├── routes/               # file-based routes (landing, join, dashboard, editor, host)
│   │       ├── features/             # feature-first UI
│   │       │   ├── landing/  join/  player/  dashboard/  editor/  host/
│   │       ├── components/           # shared UI
│   │       └── lib/                  # api client, ws client, auth (BetterAuth) client
│   └── api/                          # Hono (backend) — Clean Architecture
│       └── src/
│           ├── shared/               # cross-cutting, no business rules
│           │   ├── domain/           # base Entity, ValueObject, DomainEvent, Result<T,E>
│           │   ├── application/      # base UseCase, AppError
│           │   └── infrastructure/   # logger, config, postgres/drizzle, redis
│           ├── auth/                 # cross-cutting infra — NOT a bounded context
│           │   └── better-auth/      # BetterAuth instance + Drizzle adapter + session middleware
│           ├── modules/
│           │   ├── authoring/        # quiz CRUD + AI generation
│           │   │   ├── domain/       # Quiz, Question, Option; QuizRepository port
│           │   │   ├── application/  # CreateQuiz, UpdateQuiz, GenerateQuiz (+ moderation); LLMProvider port
│           │   │   ├── infrastructure/ # DrizzleQuizRepository, OpenAI LLMProvider
│           │   │   └── presentation/ # REST: /quizzes, /quizzes/:id, /quizzes/generate
│           │   └── engine/           # live rooms, state machine, answers, scoring
│           │       ├── domain/       # Room, GameState (lobby→…→podium), Answer, Score; RoomRepository port
│           │       ├── application/  # CreateRoom, JoinRoom, StartGame, SubmitAnswer, AdvanceQuestion, EndGame
│           │       ├── infrastructure/ # RedisRoomRepository, Redis Pub/Sub
│           │       └── presentation/ # REST: /rooms, /rooms/:code/join; WS: game events
│           └── main/
│               ├── container/        # composition root (DI wiring: ports → adapters)
│               └── server/           # Hono bootstrap, WS upgrade, BetterAuth mount
├── packages/
│   ├── shared/                       # @quiz/shared — API DTOs, WS event types, room-code util, scoring formula
│   └── db/                           # @quiz/db — Drizzle schema + migrations
├── docker/docker-compose.yml         # postgres + redis (dev)
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── eslint.config.mjs                 # eslint-plugin-boundaries
├── .prettierrc
├── .nvmrc / .tool-versions           # Node 22
└── README.md                         # layer rules + run commands
```

---

## 4. Tooling & Standards

- **Workspace:** pnpm workspaces + Turborepo (dev/build/lint/test pipelines).
- **Language:** TypeScript `strict: true` everywhere; Prettier.
- **Boundary enforcement:**
  - `eslint-plugin-boundaries` element types: `domain`, `application`, `infrastructure`, `presentation`, `shared`.
  - `dependency-cruiser` to fail builds on inward-dependency violations.
- **Test scripts:** `test:unit`, `test:integration`, `test:e2e` per app.
- **Local infra:** `docker compose up` for PostgreSQL + Redis.

---

## 5. Clean Architecture Rules (backend)

**Dependency rule:** source dependencies point inward only. `domain → application → infrastructure/presentation`; nothing inner imports anything outer.

| Layer | Allowed imports | Responsibility |
|---|---|---|
| **Domain** | stdlib, `shared/domain` | entities, value objects, domain events, repository **interfaces** |
| **Application** | `domain`, `shared` | use cases (one per action), DTOs, external ports (e.g. `LLMProvider`) |
| **Infrastructure** | `application`, `domain`, `shared`, SDKs | Drizzle repos, Redis repo, OpenAI adapter |
| **Presentation** | `application`, `shared` | Hono HTTP routes + WS handlers; parse/validate input, invoke use cases |
| **Main** | all | composition root wiring |

**Standards:** no ORM/framework models leaked past infrastructure (map persistence → entities); typed `Result<T,E>` or domain error classes; single-responsibility use cases; validate all input at the presentation boundary; constructor injection.

---

## 6. Identity at the Boundary (auth pattern)

Auth is cross-cutting; **only the presentation layer resolves identity.** Domain and application layers deal in opaque IDs only.

```ts
// auth/better-auth/require-auth.ts
export const requireAuth: MiddlewareHandler = async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Unauthorized" }, 401);
  c.set("user", session.user);          // { id, email, ... }
  await next();
};
```

```ts
// presentation — authoring controller
const user = c.get("user");
await createQuizUseCase.execute({ title, description, questions, ownerId: user.id });
```

| Surface | Identity source | Passed in |
|---|---|---|
| REST (`authoring`) | BetterAuth session → `user.id` | `ownerId` / `actorId` on rows + domain events |
| WebSocket (`engine`) | signed anonymous player token → `playerId`; leader socket authed via BetterAuth for override controls | `playerId` on answers/scores; `leaderId` for `skip`/`end` |

Use cases stamp `actorId` on domain events (e.g. `quiz_created`, `answer_submitted`).

---

## 7. Data Model (PostgreSQL / Drizzle)

- **user / session / account / verification** — BetterAuth core schema (Drizzle adapter).
- **quiz** — id, ownerId (FK user), title, description, status (`draft` | `published`), timestamps.
- **question** — id, quizId, type (`multiple_choice` | `true_false` | `picture_round` | `music_round`), prompt, payload (jsonb, type-specific), durationMs, position.
- **option** — id, questionId, text, isCorrect, position.
- **game_summary** — id, quizId, roomCode, startedAt, endedAt, playerCount, scores (jsonb).

---

## 8. Redis State & WebSocket Protocol

**Redis keys:**
- `room:{code}` (hash) — quizId, state, currentQuestionIndex, `endsAt`, leaderId, playerIds.
- `room:{code}:players:{playerId}` (hash) — name, flag, score.
- `room:{code}:answers:{qIndex}` (hash) — playerId → { optionId, submittedAt, score } (atomic `HSETNX`).
- Pub/Sub channel `room:{code}` for horizontal WS scaling.

**WS events:**
- *server → client:* `room_state`, `question_started` (with `endsAt`), `player_joined`, `answer_result`, `answer_reveal`, `final_podium`, `error`.
- *client → server:* `join`, `submit_answer`, `skip_question` (leader), `end_game` (leader).

**Server-authoritative timing:** on question start, server writes `endsAt` (UTC) to Redis + broadcasts `question_started`. Clients render a countdown from `endsAt`; they never advance state. Server transitions on `now >= endsAt` or leader `skip_question`. Answers after `endsAt` are rejected.

**Scoring (correct only):** `score = 500 + floor(500 * max(0, endsAt - submittedAt) / durationMs)` → range 500–1000.

---

## 9. Milestones

1. **Scaffold** — pnpm workspace, Turborepo, TS/ESLint(boundaries)/Prettier, Docker Compose (Postgres + Redis), empty `web` + `api` apps, `@quiz/shared` + `@quiz/db`.
2. **Drizzle schema** — BetterAuth core + quizzes/questions/options/game_summaries; initial migration.
3. **Reference slice** ✓ — `CreateQuiz` + `AddQuestionToQuiz` + `AddOptionToQuestion` end-to-end in `authoring` (entities → `QuizRepository` port → use cases → `DrizzleQuizRepository` + `payload` jsonb↔entity mapper → Hono routes → DI) with unit + integration tests, boundary checks green.
4. **Auth** ✓ — BetterAuth in Hono (Drizzle adapter), email/password, `requireAuth` middleware, session cookie; authoring routes behind `requireAuth`.
5. **AI generation** — `LLMProvider` port + OpenAI adapter; input moderation + structured-output validation; draft review flow.
6. **Engine** — Redis room state machine, WS server, join/lock, atomic answer locking, scoring, answer_reveal + final_podium.

---

## 10. Reference Vertical Slice

`authoring` → `CreateQuiz` (+ `AddQuestionToQuiz`, `AddOptionToQuestion`):
`Quiz`/`Question`/`Option` entities + `QuizRepository` interface → use cases (+ input/output DTOs) → `DrizzleQuizRepository` (with `payload` jsonb ↔ typed media mapper) → Hono routes (`POST /quizzes`, `POST /quizzes/:quizId/questions`, `POST /quizzes/:quizId/questions/:questionId/options`, all behind `requireAuth`) → container wiring. Unit test the use cases with a mocked repo; integration test against Postgres.

---

## 11. Non-Goals (v1)

- Team lobbies / democratic voting
- Late joining after a room leaves lobby (room locks permanently)
- Manual country-flag selection/override
- Per-question mid-game answer reveal or leaderboard screens
- Changing answers after first submission
- Free-text / fuzzy-match answers or media-heavy questions
