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

## Railway migration — coordinate with the source merge

All three Docker builds require repository root `/` as their build context.
Each service must select its own config file explicitly:

| Service | Root directory | Config file | Domain after cutover |
| --- | --- | --- | --- |
| Server | `/` | `/apps/api/railway.json` | existing API domain retained |
| Web | `/` | `/apps/web/railway.json` | `app.corgimoney.com` |
| Marketing (new) | `/` | `/apps/marketing/railway.json` | `corgimoney.com` |

The inspected live Web service currently uses `/web` and serves `corgimoney.com`.
Server uses `/` with Railpack autodetection. Both follow `corgimoney/corgimoney`
branch `main`. These old settings WILL NOT build this layout unchanged.
Do not apply the new paths against an old commit or merge this branch before
coordinating the settings. Prepare/stage settings and apply them with the new source.
The config files preserve auto-deploy with app-specific watch patterns, including
workspace/asset inputs. CI checks both frontends and Go on every PR for now.

Keep existing secrets and service variables. Set web build `VITE_SERVER_URL=/api`
and runtime `API_UPSTREAM=https://api.corgimoney.com` (or a tested private origin).
Caddy strips `/api` and proxies GraphQL to the existing Go `/query` route.
OAuth `/api/auth/*` redirects to the existing API origin so its state cookie
and registered callback stay on the same host;
API requests are handled before SPA fallback. Marketing build `VITE_APP_URL`
defaults to `https://app.corgimoney.com`.

Before changing domains, configure the app subdomain in DNS/Railway, set backend
`WEB_URL=https://app.corgimoney.com`, and verify the registered Google callback
and `GOOGLE_REDIRECT_URL` together. Retaining the existing API callback domain
avoids changing the provider callback solely for this reorganization. Browser
sessions still use bearer tokens; moving origins requires signing in again.
Cookie/session redesign is not part of this migration.

Move the apex domain to Marketing only after the app subdomain and sign-in work.
Check a GitHub-triggered deployment for the exact merged commit for each service,
then verify health, deep links, sign-in, and authenticated GraphQL. Local Docker
builds alone do not prove the GitHub auto-deploy trigger or DNS cutover works.
