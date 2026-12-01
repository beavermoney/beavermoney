import { run } from './build/core.mjs'
import { requestContext } from './build/runtime.mjs'

export default {
  async fetch(request, env, ctx) {
    // Each workers-go fetch starts a fresh Go instance. Enforce the shared
    // limit before entering Go so its per-process counters cannot reset it.
    const key = request.headers.get('CF-Connecting-IP') || 'unknown'
    const { success } = await env.API_LIMIT.limit({ key })
    if (!success) {
      return new Response('Too many requests', { status: 429 })
    }
    const binding = {}
    await run(requestContext(env, ctx, binding))
    return binding.handleRequest(request)
  },
}
