import { Container, getContainer } from '@cloudflare/containers'
import { backendPath } from './routing.mjs'

interface Env {
  BACKEND: DurableObjectNamespace<Backend>
  ASSETS: Fetcher
  WEB_URL: string
  GOOGLE_REDIRECT_URL: string
  FRANKFURTER_BASE_URL: string
  POSTGRES_URL: string
  SESSION_SECRET: string
  JWT_SECRET: string
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  SENTRY_DSN?: string
}

export class Backend extends Container<Env> {
  defaultPort = 3000
  sleepAfter = '10m'
  pingEndpoint = 'localhost/health'
  envVars = {
    APP_ENV: 'staging',
    PORT: '3000',
    RUN_MIGRATIONS: 'false',
    TRUST_CLOUDFLARE_PROXY: 'true',
    WEB_URL: this.env.WEB_URL,
    GOOGLE_REDIRECT_URL: this.env.GOOGLE_REDIRECT_URL,
    FRANKFURTER_BASE_URL: this.env.FRANKFURTER_BASE_URL,
    POSTGRES_URL: this.env.POSTGRES_URL,
    SESSION_SECRET: this.env.SESSION_SECRET,
    JWT_SECRET: this.env.JWT_SECRET,
    GOOGLE_CLIENT_ID: this.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: this.env.GOOGLE_CLIENT_SECRET,
    SENTRY_DSN: this.env.SENTRY_DSN ?? '',
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/') && url.pathname !== '/api')
      return env.ASSETS.fetch(request)
    const path = backendPath(url.pathname)
    if (!path) return new Response('Not found', { status: 404 })
    if (env.WEB_URL.includes('.invalid'))
      return new Response('Staging is not configured', { status: 503 })
    const clientIP = request.headers.get('CF-Connecting-IP')
    if (!clientIP)
      return new Response('Missing trusted proxy identity', { status: 400 })
    url.pathname = path
    const forwarded = new Request(url, request)
    forwarded.headers.set('CF-Connecting-IP', clientIP)
    forwarded.headers.set('X-Forwarded-Proto', 'https')
    // No automatic retries: GraphQL mutations must not be replayed.
    const response = await getContainer(env.BACKEND, 'api').fetch(forwarded)
    const result = new Response(response.body, response)
    result.headers.set('Cache-Control', 'no-store')
    return result
  },
} satisfies ExportedHandler<Env>
