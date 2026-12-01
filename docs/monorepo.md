# Monorepo development and deployment

## Local workflow

- `pnpm install --frozen-lockfile` at the root installs both TypeScript apps.
- `just worktree-dev` starts the API and web with isolated ports and shared infrastructure.
  Backend environment: `apps/api/.env`; web environment: `apps/web/.env`.
- `just marketing` starts marketing on port 5174. Set `VITE_APP_URL` in its
  `.env` to the actual web preview URL printed by `just worktree-url`.
- `just generate` runs Go generators, schema merge, and Relay in order.
- `cd apps/api && go test -race ./...` checks Go; database regression tests
  additionally require the disposable database described in `apps/api/scripts/fixtures/README.md`.
- `pnpm --filter corgimoney-web test`, `pnpm --filter corgimoney-web exec tsc --noEmit`,
  and `pnpm --filter corgimoney-web lint` check the web app.
- `pnpm --filter corgimoney-marketing typecheck` checks marketing.
- `pnpm build:web` and `pnpm build:marketing` build independently.

Keep one Go module and one pnpm workspace. Add `apps/ios` only when native work
starts; Xcode/SwiftPM will own its builds. Shared React packages can be introduced
when real duplication warrants them. Do not centralize Relay fragments.

## Railway production deployment

All three services follow `corgimoney/corgimoney` branch `main` and use the
repository root `/` as their Docker build context. Railway service settings
select each Dockerfile directly (the deployment API rejects deprecated
`railway.json` / `railway.toml` config files):

| Service | Dockerfile path | Domain |
| --- | --- | --- |
| Server | `apps/api/Dockerfile` | `api.corgimoney.com` |
| Web | `apps/web/Dockerfile` | `app.corgimoney.com` |
| Marketing | `apps/marketing/Dockerfile` | `corgimoney.com` |

Health checks use `/health`. The Docker image supplies the start command.
Watch patterns are configured in Railway: Server watches `/apps/api/**` and
`/.dockerignore`; frontends watch their own app directory, `/assets/**`,
`/package.json`, `/pnpm-lock.yaml`, `/pnpm-workspace.yaml`, and `/.dockerignore`.
Web additionally watches `/contracts/**`. CI checks all apps on every PR/push.
Changes to these Railway service settings must be applied through Railway;
Dockerfile and Caddyfile edits take effect through GitHub auto-deploy.

Web builds with `VITE_SERVER_URL=/api`. Runtime `API_UPSTREAM` is
`http://server.railway.internal:8080`; `AUTH_ORIGIN` is `https://api.corgimoney.com`.
The upstream uses Railway's encrypted private network: sending these requests
through the public Cloudflare hostname can trigger a 403 before reaching Go.
Caddy strips `/api` for backend requests;
`/api/auth/*` redirects to the existing API host so OAuth's temporary state
cookie and registered callback stay on the same host. The backend's `WEB_URL`
is `https://app.corgimoney.com`. Google callback configuration is retained.
Marketing's `VITE_APP_URL` defaults to `https://app.corgimoney.com`.

Cloudflare proxies the app and marketing domains to their respective Railway
custom-domain targets. TLS/ownership must be verified in Railway whenever a
hostname changes. Browser sessions still use bearer tokens; moving origins
requires signing in again. Cookie/session redesign is separate work.

For future changes, verify the exact pushed commit in GitHub CI and Railway's
deployments, then test health, deep links, sign-in, and authenticated GraphQL.
App and marketing deployments are independent; shared assets trigger both.
