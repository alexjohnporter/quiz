/**
 * auth/better-auth — cross-cutting auth infrastructure (Milestone 4).
 *
 * This is NOT a bounded context. BetterAuth is the implementation of leader
 * auth (email/password now, OAuth fast-follow), living here as:
 *
 *   - index.ts        -> the `betterAuth()` instance (Drizzle adapter)
 *   - require-auth.ts -> Hono middleware exposing `c.get("user")`
 *
 * Only the presentation layer calls these; domain/application see opaque IDs.
 */
