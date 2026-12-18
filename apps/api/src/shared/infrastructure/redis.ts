import Redis from 'ioredis'
import { loadConfig } from './config'

let redis: Redis | undefined

/** Lazily connect to Redis so the server can boot without a running instance. */
export function getRedis(): Redis {
  if (!redis) redis = new Redis(loadConfig().REDIS_URL, { lazyConnect: true })
  return redis
}
