import { createDb, type Database } from '@quiz/db'
import { loadConfig } from './config'

let db: Database | undefined

/** Lazily connect to Postgres so the server can boot without a running DB. */
export function getDb(): Database {
  if (!db) db = createDb(loadConfig().DATABASE_URL)
  return db
}
