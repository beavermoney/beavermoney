# Cloudflare + PlanetScale migration preparation

Prepared on `chore/cloudflare-prep` in an isolated checkout. Rebased on 2026-11-09
onto latest `origin/main` (`bf04849`), including the released mobile UI and offline
support. No cloud resources, secrets, DNS, or production data have been changed.
The migration is being performed one step at a time with the user.

## Architecture

Workers Static Assets serves `web/dist`. `/api/query`, `/api/health`, and Google
OAuth endpoints are forwarded by a Worker to the existing Go server in a
Cloudflare Container. The Worker strips `/api`. `/auth/callback` remains a SPA
route. Build the web app with `VITE_SERVER_URL=/api`.

PlanetScale **Postgres**, not Vitess/MySQL, keeps the existing numeric(36,18)
fields, triggers, identity sequences, and Ent transaction/privacy behavior.
The Go server connects over TLS using POSTGRES_URL, without Hyperdrive. Its pool
is capped at ten connections per instance. There is one staging instance with a
ten-minute idle timeout; measure cold starts and database latency before choosing
production sizing, placement, or scaling. Redis is not required by current code.

## Files and defaults

- `Dockerfile`: non-root runtime, API and separate migration binary; no secrets
  baked into the image. Runtime defaults to production and disables migrations.
- `deploy/cloudflare/wrangler.jsonc`: staging-only scaffold. Public workers.dev
  and preview URLs are disabled; no live domain is attached. Replace `.invalid`
  origin placeholders and add a staging custom domain when deploying staging.
- `APP_ENV=production` or `staging`: disables local login/demo seeding and enables
  secure OAuth cookies. Invalid values fail startup. Without APP_ENV, legacy
  Railway detection remains for compatibility; local development still works.
- `RUN_MIGRATIONS=false`: required for the deployed API. Existing non-container
  startup behavior remains unchanged unless this setting is supplied.
- `TRUST_CLOUDFLARE_PROXY=true`: only for the private container behind our Worker.
  Never enable it for a publicly reachable origin accepting arbitrary headers.
- Graceful SIGTERM shutdown and bounded connection pooling support container restarts.

## Local validation (no deployment)

From the repository root:

```sh
go test ./cmd/server/... ./cmd/migrate
pnpm --dir web install --frozen-lockfile
VITE_SERVER_URL=/api pnpm --dir web build
pnpm --dir deploy/cloudflare install --frozen-lockfile
pnpm --dir deploy/cloudflare check
pnpm --dir deploy/cloudflare test
WRANGLER_SEND_METRICS=false pnpm --dir deploy/cloudflare dry-run
docker build --platform linux/amd64 -t beavermoney-cloudflare:prep .
```

The local shell may export a stale GOROOT; `env -u GOROOT go test ...` uses the
installed toolchain consistently. Container compilation uses Go 1.26.8.
The `dry-run` command skips container builds and bundles/validates the Worker locally.
Use `dry-run:full` to also build the image. Neither proves deployed
container networking, Google OAuth, or PlanetScale permissions.

## Next: staging

1. Select the final release source and bring these changes onto it. Keep ongoing
   UI/mobile changes intact. Review the diff and rerun checks.
2. Create a PlanetScale Postgres staging database near the intended compute
   region. Use a sanitized copy when possible. Restore the full schema/data,
   functions, triggers, identity sequence state, and migration history. Rehearse
   on this database before touching production. A fresh restore should load data
   before installing balance-maintaining triggers so imported balances are not
   applied twice. Do not restore into an already migrated database blindly.
3. Set a real staging origin in WEB_URL and matching Google callback in
   GOOGLE_REDIRECT_URL: `https://STAGING_HOST/api/auth/google/callback`.
   Register that exact callback with Google. Add a custom-domain route to Wrangler.
   Keep APP_ENV staging/production, not development.
4. Populate Worker secrets (never commit credentials): POSTGRES_URL,
   SESSION_SECRET, JWT_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET; optionally
   SENTRY_DSN. Use fresh staging secrets. Use a TLS-verifying PlanetScale connection
   string and least-privilege runtime credentials. The Worker explicitly forwards
   these secrets to the container. Verify the configured Frankfurter `/v2` API.
5. Run migrations once using a migration-capable **direct** Postgres connection:
   set POSTGRES_URL securely in the environment, then run from the repository root:

   ```sh
   go run ./cmd/migrate
   # Or use the image, passing the existing environment variable without its value:
   docker run --rm --env POSTGRES_URL --entrypoint /app/migrate beavermoney-cloudflare:prep
   ```

   Use a direct connection for migration advisory locks, not a transaction pooler.
   This command modifies the selected database; do not run it during preparation.

6. Build the SPA with `/api`, then deploy from `deploy/cloudflare` using Wrangler.
   There is deliberately no automatic deploy workflow in this branch.
7. Verify secure Google login, logout and frontend callback, deep links, unauthorized
   requests, household separation and member roles, demo protection, transfer/edit/
   delete balances, investment buys/sells/moves, FX precision, and read-after-write.
   Check total balances against the source and inspect sequence next values.
8. Verify cold starts, concurrent requests, process restarts, trusted client-IP
   rate limiting, outbound market/FX access, secret rotation, and recovery from
   database errors. `/health` is process liveness, not a DB readiness guarantee.

## After staging: production cutover

Only after staging passes: choose database availability/backups and container
placement/sizing; create a separate production Worker/config/database/secrets.
Preserve JWT/session secrets only if deliberately retaining existing sessions.
Register the production OAuth callback before switching traffic.

Pause writes on the old deployment, take a fresh backup, restore the final data,
run needed migrations, reconcile balances/counts/sequence values, and then switch
the domain. Keep the old deployment available but read-only. Verify Google login
and a complete transaction workflow before reopening writes.

Rollback before new writes can restore routing to the old deployment. After new
writes occur, freeze writes and reconcile/copy them back before routing to the old
database; a DNS rollback alone would lose those writes. Establish this procedure
and verify a backup restore before cutover. Do not delete Railway resources until
the new deployment is stable and rollback is no longer needed.

## References

- https://developers.cloudflare.com/containers/examples/container-backend/
- https://developers.cloudflare.com/containers/api/container-class/
- https://developers.cloudflare.com/containers/examples/env-vars-and-secrets/
- https://developers.cloudflare.com/containers/platform/pricing/
- https://planetscale.com/docs/postgres/extensions

## Validation after rebasing (2026-11-09)

Passed on the rebased branch:

- Full Go test suite.
- Frontend: all 21 test files / 121 tests, TypeScript, production build with `/api`,
  formatting/lint for the changed Vite configuration, and Astryx built-app checks.
- Worker: TypeScript, routing tests, and Wrangler dry run with container rollout disabled.
- Linux amd64 Docker image build (API and migration binaries).
- Disposable local Postgres 17: migration image applied the full schema and reran
  without errors; all four accounting triggers were installed.
- Built container: health endpoint, unauthenticated GraphQL rejection, no development
  login token issued, and graceful shutdown with exit code zero. Temporary containers
  and network were removed afterward.

The rebase introduced offline support whose navigation fallback also matched the new
same-origin `/api` endpoints. Added `navigateFallbackDenylist` for `/api` so Google
OAuth navigations reach the backend; verified the exclusion in the generated service
worker. The browser-side `/auth/callback` remains a frontend route.

PlanetScale restore/permissions, real Google OAuth, deployed networking, accounting
reconciliation, and production cutover checks remain for later migration steps.
No cloud resources or production data were changed during this validation.
