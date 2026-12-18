import { serve } from '@hono/node-server'
import { loadConfig } from '../../shared/infrastructure/config'
import { logger } from '../../shared/infrastructure/logger'
import { createApp } from './app'

const config = loadConfig()

serve({ fetch: createApp().fetch, port: config.PORT })
logger.info(`api listening on http://localhost:${config.PORT}`)
