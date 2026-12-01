using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [(name = "smoke", worker = (
  globalOutbound = "mock-sentry",
  compatibilityDate = "2026-11-01",
  modules = [
    (name = "smoke.mjs", esModule = embed "smoke.mjs"),
    (name = "index.mjs", esModule = embed "index.mjs"),
    (name = "build/core.mjs", esModule = embed "build/core.mjs"),
    (name = "build/runtime.mjs", esModule = embed "build/runtime.mjs"),
    (name = "build/wasm_exec.js", esModule = embed "build/wasm_exec.js"),
    (name = "build/app.wasm", wasm = embed "build/app.wasm")
  ]
)), (name = "mock-sentry", worker = (
  compatibilityDate = "2026-11-01",
  modules = [(name = "sentry.mjs", esModule = embed "smoke-sentry.mjs")]
))]);
