# Coding Standards

Standards for the Quiz App monorepo. These are not aspirational — they are encoded in the
tooling (`eslint-plugin-boundaries`, `tsc --noEmit`, Prettier) and reflected in the folder
structure. When in doubt, make the tooling enforce a rule rather than relying on reviewers.

- Architecture: [docs/plan.md](docs/plan.md) · Product spec: [docs/spec.md](docs/spec.md)

---

## 1. Architecture at a Glance (Clean Architecture)

```
apps/api/src/
├── shared/                      # cross-cutting, NO business rules
│   ├── domain/                  # base Entity, DomainEvent, Result<T, E>
│   ├── application/             # base UseCase, AppError
│   └── infrastructure/          # config, logger, db, redis
├── auth/                        # cross-cutting (BetterAuth) — NOT a bounded context
├── modules/
│   ├── authoring/               # quiz CRUD + AI generation
│   └── engine/                  # live rooms, state machine, answers, scoring
│       └── {domain, application, infrastructure, presentation}/
└── main/
    ├── container/               # composition root (DI wiring)
    └── server/                  # Hono bootstrap, WS upgrade
```

**Only two bounded contexts exist: `authoring` and `engine`.** Auth and shared are
cross-cutting. Do not invent new top-level contexts without revisiting the architecture —
five contexts was explicitly rejected as overkill.

---

## 2. The Dependency Rule

Source dependencies point **inward only**. Inner layers never import outer layers.

| Layer | May import | Owns |
| --- | --- | --- |
| **domain** | `shared`, `domain` | entities, value objects, domain events, repository **interfaces** |
| **application** | `shared`, `domain`, `application` | use cases, DTOs, external ports (`LLMProvider`) |
| **infrastructure** | `shared`, `domain`, `application`, `infrastructure` | Drizzle/Redis repos, external SDK adapters |
| **presentation** | `shared`, `application`, `presentation` | Hono routes + WS handlers |
| **main** | everything | composition root wiring |
| **auth** | `shared`, `auth` | BetterAuth instance + middleware |

This table is **enforced automatically** by `eslint-plugin-boundaries` in
[`eslint.config.mjs`](eslint.config.mjs). A violation fails `pnpm lint`.

### No leaking ORM/framework models

- Infrastructure repositories map persistence rows → domain entities **before** returning.
- Domain/application code never imports Drizzle column types, Hono types, or BetterAuth.
- External packages (`hono`, `drizzle-orm`, `ioredis`, `better-auth`, `@quiz/db`) may only be
  imported from `infrastructure` or `main` (or `auth`). They are never referenced from
  `domain` or `application`.

---

## 3. SOLID

### S — Single Responsibility
One use case = one user intent. `CreateQuizUseCase` creates; it does not validate
moderation, save, and publish in the same class.

```ts
class CreateQuizUseCase implements UseCase<CreateQuizInput, Quiz> { /* just creates */ }
```

Keep functions small and do-one-thing. A function that needs "and" in its name is a smell
(`parseAndValidate` → split into `parse` + `validate`).

### O — Open/Closed
Extend behaviour by adding new implementations of a port, not by editing a use case.
The canonical example in this repo is AI generation:

```ts
// application port — stays closed to modification
export interface LLMProvider {
  generateQuiz(input: GenerateQuizInput): Promise<QuizDraft>
}

// infrastructure adapters — extend by adding new ones (OpenAI now, Anthropic/Gemini later)
export class OpenAIProvider implements LLMProvider { /* ... */ }
```

Adding a provider adds a file; it does not touch `GenerateQuizUseCase`.

### L — Liskov Substitution
Any repository/port implementation must be swappable without the caller caring.
A `QuizRepository` backed by Drizzle and a test double must satisfy the same interface with
the same observable behaviour. Use cases depend on the interface and are tested with fakes.

### I — Interface Segregation
Keep ports small and purpose-specific. Prefer `LLMProvider` + `QuizRepository` as separate
interfaces over one god-port `QuizService` that mixes persistence and generation. A consumer
should only see the methods it needs.

### D — Dependency Inversion
High-level policy depends on abstractions, not concretions.

- Use cases declare their dependencies in the **constructor** and depend on interfaces.
- Concrete adapters are injected in `main/container` (the composition root) — nowhere else.
- The domain/application layers must never `new` up an infrastructure adapter.

```ts
// application — depends on the port
class CreateQuizUseCase implements UseCase<CreateQuizInput, Quiz> {
  constructor(private readonly quizzes: QuizRepository) {}
}

// main/container — wires the concrete adapter
const createQuiz = new CreateQuizUseCase(new DrizzleQuizRepository(getDb()))
```

**Constructor injection everywhere.** No service locators, no singletons fetched from a
global registry inside use cases.

---

## 4. DRY (Don't Repeat Yourself)

- **Share cross-cutting concerns in `@quiz/shared`** (`packages/shared`): room-code
  generation, the scoring formula, WS event types, and quiz DTOs live here **once**, because
  both the API and the web client (and future iOS client) consume them. Never re-declare a
  type or constant that already exists in `@quiz/shared`.
- **Share base abstractions in `apps/api/src/shared/`**: `Result`, `Entity`, `DomainEvent`,
  `UseCase`, `AppError`. Module layers reuse these instead of inventing local equivalents.
- **The rule of three:** factor out a helper only after the third real duplication, not the
  first. Premature abstraction is worse than a little duplication.
- **Do not DRY across contexts.** `authoring` and `engine` may both "save a quiz"-ish thing;
  that does not mean they share code. If the same concern genuinely appears in both, it
  belongs in `shared`, not in one context importing the other (that would violate the
  dependency rule).

---

## 5. Clean Code

### Error handling
- Use `Result<T, E>` for expected failures (validation, not-found, business rules).
- Throw (or return) `AppError` for unexpected/exceptional conditions, with a `statusCode`.
- No throwing raw strings. No swallowing errors silently — log with `logger.error` and
  rethrow or translate to a `Result`.

```ts
import { ok, err, type Result } from '../../shared/domain'
import { AppError } from '../../shared/application'

function findQuiz(id: string): Result<Quiz, AppError> {
  const quiz = repo.get(id)
  return quiz ? ok(quiz) : err(new AppError('Quiz not found', 'NOT_FOUND', 404))
}
```

### Naming
- Intent-revealing names; no single-letter variables except loop indexes (`i`, `j`).
- Booleans read as questions: `isCorrect`, `hasExpired`, `isRoomCodeValid`.
- Use cases are verbs: `CreateQuiz`, `JoinRoom`, `SubmitAnswer`, `AdvanceQuestion`.
- No magic numbers. The scoring floor/ceiling are `MIN_SCORE`/`MAX_SCORE` in
  `@quiz/shared`; the timer default is a named constant, not `20000`.

### Structure
- Early returns over deep nesting.
- Validate all external input at the **presentation** boundary (zod) before it reaches a
  use case. Use cases may still assert invariants, but they should not re-parse raw HTTP.
- Keep domain entities responsible for their own invariants (e.g. an option list with no
  correct answer is rejected by the entity, not by the controller).

### Safety
- Always render user-provided names as **plain text** (no HTML injection).
- Strip control characters and validate names at the boundary (see spec §3.4).

---

## 6. Identity at the Boundary

Auth is cross-cutting. **Only `presentation` resolves identity**; domain and application
deal in opaque IDs.

```ts
// presentation — resolves the session, passes the ID inward
const user = c.get('user')
await createQuiz.execute({ ...input, ownerId: user.id })
```

| Surface | Identity source | Passed inward |
| --- | --- | --- |
| REST (`authoring`) | BetterAuth session → `user.id` | `ownerId` / `actorId` |
| WebSocket (`engine`) | signed anonymous player token → `playerId`; leader socket via BetterAuth | `playerId`, `leaderId` |

Use cases stamp `actorId` onto domain events. Never thread a request/session object through
the domain or application layers.

---

## 7. TypeScript Standards

- `strict: true` (enforced by `tsconfig.base.json`) — no exceptions.
- **No `any`.** If a type is genuinely unknown, use `unknown` and narrow it.
- `noUncheckedIndexedAccess` is on — handle the `undefined` case when indexing.
- Prefer `type` aliases for unions and shapes; use `interface` for objects you expect to
  extend.
- Discriminated unions for events (see `WsServerEvent` in `@quiz/shared`) over stringly-typed
  payloads.
- Keep `verbatimModuleSyntax` **off** in the web app (TanStack Start server/client bundle
  leak) — do not re-enable it.

---

## 8. Testing

- **Unit** — domain + application, with mocked ports (fast). One test file per use case.
- **Integration** — infrastructure against real Postgres/Redis.
- **E2E** — full flow through the HTTP/WS presentation layer.
- Arrange/Act/Assert. Name tests `should <behaviour> when <condition>`.
- A use case with no test is incomplete — the reference slice (`CreateQuiz`) is the template.

---

## 9. Tooling (how these are enforced)

| Concern | Tool | Command |
| --- | --- | --- |
| Architecture boundaries | `eslint-plugin-boundaries` | `pnpm lint` |
| Types | `tsc --noEmit` (strict) | `pnpm typecheck` |
| Formatting | Prettier | `pnpm format` / `pnpm format:check` |
| Task orchestration | Turborepo | `pnpm dev` / `pnpm build` |

Rules should fail the build, not the review. If a standard cannot be enforced by tooling,
write it here and expect it to be honoured in review.
