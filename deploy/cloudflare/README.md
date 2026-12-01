# CorgiMoney staging Worker

From the repository root, run `python3 deploy/cloudflare/build.py` with Go 1.27.3, Python 3 and Binaryen (`wasm-opt`). The build pins the CorgiMoney Ent fork by commit through a separate module file, isolates Ent generator imports and the auto-migration client, pre-renders the existing playground, and uses Fetch for OTLP. Wrangler uploads a single Wasm module with the workers-go JavaScript glue.

Run the local acceptance checks with workerd 2026-11-04 or later and Wrangler 4.158.0:

```sh
workerd test deploy/cloudflare/smoke.capnp
wrangler deploy --config deploy/cloudflare/wrangler.jsonc --dry-run
```

The smoke test supplies synthetic bindings. It exercises the Go router and authenticated GraphQL execution without connecting to a database. The rate-limit binding applies across requests before each new Go instance starts. Staging always uses hosted auth and secure cookies.

## Staging release

Use a dedicated staging PostgreSQL origin and its Hyperdrive configuration in the CorgiMoney account. For the initial correctness checks, use a Hyperdrive configuration with query caching disabled. From the repository root, run `go run ./cmd/server prepare-db` with `POSTGRES_URL` and `FRANKFURTER_BASE_URL` set for staging. This applies migrations and runs setup. It does not seed demo users.

Register the staging Worker's `/auth/google/callback` URI with the Google client. Keep a JSON file outside the checkout containing the staging values for `JWT_SECRET`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `SENTRY_DSN`. The deployment command checks the authenticated account name and selects its exact ID before uploading the code and secrets.

```sh
python3 deploy/cloudflare/stage.py \
  --hyperdrive-id "$STAGING_HYPERDRIVE_ID" \
  --web-url "$STAGING_WEB_URL" \
  --google-redirect-url "$STAGING_GOOGLE_REDIRECT_URL" \
  --frankfurter-url "$STAGING_FRANKFURTER_URL" \
  --secrets-file "$STAGING_SECRETS_FILE"
```

Add `--dry-run` for an account-specific packaging check. The deployment script uses the `wrangler` executable on PATH or the executable named by `WRANGLER`. The base Wrangler configuration is for local checks. The staging script generates the configuration with the real account, Hyperdrive binding, and app URLs.

Verify a real login, authenticated read, exact-decimal write, rollback, concurrent requests and outbound FX request against staging. Confirm an operation reaches Sentry and record cold and warm request timings before routing frontend traffic to the Worker.

## Rebrand validation (2026-12-01)

This experiment was ported onto Corgi Money main at `7c5cff7`, with new module
paths, transferred Ent fork checksums and Corgi deployment names. Native and Wasm
builds pass; the optimized Wasm is 50.62 MiB. It has not been deployed.

The workerd smoke test passes health, unauthenticated rejection and an authenticated
GraphQL request, then fails in Sentry outbound HTTP with an `Illegal invocation`
error. The original pre-rebrand artifact reproduces the same failure under the
same workerd version. This is an existing prototype limitation, not a production
release validation result. Resolve it and packaging limits before deployment.
