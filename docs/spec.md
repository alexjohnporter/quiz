# Real-Time Quiz App — Product & Technical Specification (v1.1)

> **Changes in this revision** (from v1)
> 1. **Leader auth** → **BetterAuth running in the Hono API** (single source of truth shared by the web app and future iOS clients), shipping email/password first with OAuth as a fast-follow.
> 2. **AI generation** → **pluggable LLM adapter**, default implementation **OpenAI**.
> 3. **Deployment** → **self-hosted Docker**, Cloudflare as CDN/edge only.

## 1. Overview
A real-time multiplayer quiz application where **quiz leaders** create quizzes (manually or via AI) and launch synchronized live rooms, while **players** join frictionlessly with no account required. The live game loop is **fully server-authoritative and autonomous**, allowing quizzes to run to completion even if the quiz leader disconnects or walks away (supporting future scheduled auto-quizzes).

## 2. Tech Stack & Architecture
Separated frontend and backend architecture:

* **Frontend:** **TanStack Start** (TypeScript)
  * Handles landing/join flow, mobile-first player game screen, leader dashboard, manual/AI quiz editor, and live room host view.
* **Backend API & WebSockets:** **Hono** (TypeScript)
  * REST API for auth, quiz CRUD, AI quiz generation, and room creation.
  * **Auth:** **BetterAuth** server (email/password, OAuth fast-follow) — the single source of truth shared by the web app and future iOS clients (see §3.1).
* **Primary Database:** **PostgreSQL** with **Drizzle ORM**
  * Persistent storage for quiz leader accounts, quizzes, questions, options, and historical game summaries.
* **Real-Time State & Coordination:** **Redis** (from day one)
  * Stores active room state, authoritative `endsAt` timestamps, atomic player answers, live scores, and Pub/Sub for horizontal WebSocket scaling.
* **AI Generation:** **pluggable LLM adapter** with a default **OpenAI** implementation; swap Anthropic/Gemini later with minimal change (see §4.3).

### 2.1 Deployment: Self-Hosted Docker
* **Docker Compose** orchestration for three services: **Hono API/WS**, **PostgreSQL**, and **Redis**.
* **Cloudflare** sits in front as **CDN/edge only** — TLS termination, caching static assets, and IP-country headers (`CF-IPCountry`) for flag auto-detection. No Workers compute in v1.
* The Hono service is **stateless** across replicas: all live game state lives in Redis, so WS connections can be horizontally scaled via Redis Pub/Sub.

## 3. Accounts, Roles & Identity

### 3.1 Quiz Leaders (Authenticated)
* Must sign up / log in to create, edit, save, and launch quizzes.
* **Auth stack:** **BetterAuth running in the Hono API** — a single source of truth shared by the web app and future iOS clients.
  * **v1 ships with email + password** (hashed, with BetterAuth session cookies).
  * **Fast-follow:** OAuth providers (Google/GitHub) plug into BetterAuth with minimal additional code — designed in from the start, not retrofitted.
* When connected to a live room, leaders receive optional override controls (e.g., **Skip to Next Question**, **End Game Early**).
* **Disconnect Resilience:** If a quiz leader refreshes, drops connection, or walks away, the game continues autonomously with zero interruption.

### 3.2 Players (Anonymous / No Sign-Up)
* **Game Model:** Individual players only (v1). Groups wishing to play together share a single device and enter a team name.
* **Joining:** Enter a **6-character alphanumeric room code**, scan a QR code, or open a direct link from the landing page.
* **Room Locking:** Once a game leaves `lobby`, the room **locks permanently**. Late joiners are rejected.
* **Reconnection:** Upon joining, the server issues a **signed anonymous session token** stored in the browser so existing players can refresh or reconnect mid-quiz without losing their identity, flag, or score.

### 3.3 Country Flags
* **Auto-detect only** on join via request headers / IP geolocation (e.g., `CF-IPCountry` or equivalent).
* Neutral globe icon fallback if the country cannot be determined.
* **No manual override dropdown** in the lobby.

### 3.4 Player Name Safety
* Players may choose an **auto-generated name** (e.g., `SwiftFox`) or enter **free text**.
* Free-text validation rules:
  * **Length & Characters:** 2–20 characters; alphanumeric, spaces, and hyphens only.
  * **Moderation:** Server-side profanity/slur blocklist check; flagged names are rejected with a friendly prompt or fall back to an auto-generated name.
  * **Sanitization:** Strip HTML/control characters and always render as safe plain text.

## 4. Question Types & AI Generation

### 4.1 Supported Question Types (v1)
* **Multiple Choice:** 4 options, 1 correct answer.
* **True / False:** 2 options, 1 correct answer.

*(Free-text typed answers and image/audio questions are deferred past v1.)*

### 4.2 Manual Quiz Creation
* Leaders create quizzes with a title, description, and ordered list of questions.
* Each question has a **configurable duration timer** (e.g., 15–30s default).

### 4.3 AI Quiz Generation & Two-Layer Safety
* **Pluggable adapter:** a single `LLMProvider` interface handles structured generation; the **default implementation is OpenAI**. Anthropic/Gemini adapters can be added without touching quiz-generation logic.
* Leader provides: **topic**, **difficulty**, and **question count**.
* **Layer 1 — Input Moderation:** Backend pre-filters/moderates the topic prompt before calling the LLM (blocking illegal, overtly sexual, or otherwise unsafe topics).
* **Layer 2 — Output Validation & Filtering:** The LLM is called with strict safety instructions and **structured JSON schema output** validation (OpenAI structured outputs), followed by post-generation content filtering.
* **Mandatory Draft Review:** AI-generated quizzes always open as an **editable draft** preview. Leaders must review and explicitly save before publishing or launching a live room.

## 5. Game State Machine & Synchronization

### 5.1 State Transitions
```text
lobby
  -> question_active (Q1)
  -> question_active (Q2)
  ...
  -> question_active (Qn)
  -> answer_reveal (all questions & correct answers revealed at the end)
  -> leaderboard / final_podium
```

### 5.2 Server-Authoritative Timing
* On each question start, the Hono backend writes the authoritative `endsAt` UTC timestamp to Redis and broadcasts a `question_started` event over WebSockets.
* Clients render a synced countdown derived from `endsAt` and **never advance state on their own**.
* The server transitions to the next state when either:
  * `now >= endsAt` (timer expires), **or**
  * A connected quiz leader triggers a `skip_question` event.
* **Answer reveal and leaderboard always happen at the end of the quiz**, after all questions have been answered.

### 5.3 Future Readiness: Scheduled Auto-Quizzes
* Because the Redis/server state machine runs autonomously without requiring an active leader socket, future versions can add scheduled start times with minimal architectural changes.

## 6. Answer Locking & Scoring

### 6.1 Atomic First-Click Locking
* Players' answers **lock permanently on their first click**.
* Enforced atomically in Redis (e.g., `HSETNX` or Lua script) so double-taps, retries, or race conditions cannot overwrite a submitted answer.
* Any submission received after `endsAt` is rejected server-side.

### 6.2 Scoring Formula
* Incorrect or unanswered: **0 points**.
* Correct answer: **500 to 1,000 points**, decaying linearly with response time remaining before `endsAt`:
  $$\text{score} = 500 + \left\lfloor 500 \times \frac{\max(0, \text{endsAt} - \text{submittedAt})}{\text{durationMs}} \right\rfloor$$

## 7. Non-Goals for v1
* Team lobbies or democratic team voting
* Late joining after a quiz leaves the lobby
* Manual country flag selection/override
* Per-question mid-game answer reveal or leaderboard screens
* Changing answers after initial submission
* Free-text / fuzzy-match answers or media-heavy questions
