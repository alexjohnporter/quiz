export * from './auth-schema'
export * from './schema'
export * from './client'

// Re-export the query operators consumers need so they always use the same
// drizzle-orm copy as the schema/client types above (avoids duplicate-copy
// type clashes when other packages pull a second drizzle-orm via peers).
export { and, asc, count, desc, eq, inArray, or, sql } from 'drizzle-orm'
