import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { loadConfig } from '../../shared/infrastructure/config'
import { logger } from '../../shared/infrastructure/logger'

const app = new Hono()

app.get('/', (c) => c.text('Quiz API'))
app.get('/health', (c) => c.json({ status: 'ok', uptime: process.uptime() }))

const config = loadConfig()

serve({ fetch: app.fetch, port: config.PORT })
logger.info(`api listening on http://localhost:${config.PORT}`)
