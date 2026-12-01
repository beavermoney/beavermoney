// The upstream core imports this module to obtain its precompiled Wasm.
// Corgi Money only handles HTTP, so it only needs the sockets binding.
import { connect } from 'cloudflare:sockets'
import mod from './app.wasm'

export async function loadModule() {
  return mod
}

export function requestContext(env, ctx, binding) {
  return { env, ctx, binding, connect }
}
