# Quiz App

Real-time multiplayer quiz application.

- **Spec** — [`docs/spec.md`](docs/spec.md)
- **Plan** — [`docs/plan.md`](docs/plan.md)
- **Progress** — [`docs/progress.md`](docs/progress.md)
- **Coding Standards** — [`CODING_STANDARDS.md`](CODING_STANDARDS.md)

## Milestones

- [x] M1 — Scaffold (monorepo, tooling, Docker Compose, apps + packages)
- [x] M2 — Drizzle schema + migration
- [x] M3 — Reference slice: `CreateQuiz` + question/option creation in `authoring`
- [x] M4 — Auth (BetterAuth in Hono, email/password)
- [ ] M5 — AI generation (`LLMProvider` + OpenAI)
- [ ] M6 — Engine (Redis state machine + WebSockets)

## To Do
- Create a standard error response type for apiCr

## Stack

| Layer | Tech |
| --- | --- |
| Web | TanStack Start + React 19 + Vite |
| API / WebSockets | Hono 5 |
| Database | PostgreSQL + Drizzle ORM |
| Real-time | Redis (state + Pub/Sub) |
| Auth | BetterAuth (in Hono, shared by web + future iOS) |
| AI | Pluggable LLM adapter (OpenAI default) |

## Repo layout

- `apps/web` — TanStack Start frontend
- `apps/api` — Hono backend (Clean Architecture: `authoring` + `engine` contexts)
- `packages/shared` — shared types, room codes, scoring, WS events
- `packages/db` — Drizzle schema + migrations

## Prerequisites

- Node 24+ (`nvm use` or `asdf install`)
- pnpm 9+
- Docker (for PostgreSQL + Redis)

## Getting started

```bash
pnpm install
cp .env.example .env

# start Postgres + Redis
docker compose -f docker/docker-compose.yml up -d

# run everything (web on :3000, api on :3001)
pnpm dev
```

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | run web + api (Turborepo) |
| `pnpm typecheck` | typecheck all packages |
| `pnpm lint` | ESLint incl. Clean Architecture boundary rules |
| `pnpm build` | production build |
| `pnpm format` | Prettier write |
| `pnpm db:generate` / `pnpm db:migrate` | Drizzle migration workflow |

## Clean Architecture (API)

Dependencies point inward only: `domain → application → infrastructure/presentation`.
Boundary violations fail `pnpm lint` via `eslint-plugin-boundaries`.
