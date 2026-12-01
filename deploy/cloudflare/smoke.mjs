import worker from './index.mjs'

export default {
  async test() {
    const tasks = []
    const ctx = { waitUntil: task => tasks.push(task) }
    const env = {
      WEB_URL: 'https://frontend.invalid',
      JWT_SECRET: 'isolated-smoke-jwt',
      SESSION_SECRET: 'isolated-smoke-session',
      FRANKFURTER_BASE_URL: 'https://fx.invalid',
      HYPERDRIVE: { connectionString: 'postgres://fixture:fixture@db.invalid/staging' },
      API_LIMIT: { limit: async () => ({ success: true }) },
    }
    async function check(path, status, init) {
      const res = await worker.fetch(new Request('https://stage.invalid' + path, init), env, ctx)
      const body = await res.text()
      if (res.status !== status) throw Error(path + ' returned ' + res.status)
      return { res, body }
    }
    const { body } = await check('/health', 200)
    if (body !== 'OK') throw Error('health response mismatch')
    await check('/query', 401, { method: 'POST' })
    const encode = value => btoa(value).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
    const tokenData = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' +
      encode(JSON.stringify({ user_id: '1', exp: Math.floor(Date.now() / 1000) + 60 }))
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey('raw', encoder.encode(env.JWT_SECRET),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(tokenData))
    const token = tokenData + '.' + encode(String.fromCharCode(...new Uint8Array(signature)))
    env.SENTRY_DSN = 'https://fixture@sentry.invalid/1'
    const result = await check('/query', 200, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ query: '{ __typename }' }),
    })
    if (JSON.parse(result.body).data?.__typename !== 'Query') throw Error('GraphQL query failed')
    await Promise.all(tasks)
    if (!(await (await fetch('https://sentry.invalid/count')).json())) {
      throw Error('no OTLP trace received after the authenticated query')
    }
    delete env.SENTRY_DSN
    const page = await check('/', 200)
    if (!page.body.includes('GraphQL playground')) throw Error('playground missing')
    const local = await worker.fetch(new Request('https://stage.invalid/auth/local/callback'), env, ctx)
    if (local.headers.get('Location')?.includes('token=')) throw Error('local login issued token')
    await local.text()
    env.API_LIMIT.limit = async () => ({ success: false })
    await check('/health', 429)
  },
}
