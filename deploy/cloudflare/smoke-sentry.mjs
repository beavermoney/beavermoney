// Mounted as the test Worker's outbound service. No requests leave workerd.
let traces = 0

export default {
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/count') return Response.json(traces)
    if (url.hostname === 'sentry.invalid' && url.pathname.endsWith('/integration/otlp/v1/traces/')
        && request.headers.has('X-Sentry-Auth') && (await request.arrayBuffer()).byteLength > 0) {
      traces++
    }
    return new Response(null, { headers: { 'Content-Type': 'application/x-protobuf' } })
  },
}
