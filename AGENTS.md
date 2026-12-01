# CORGI MONEY - PROJECT KNOWLEDGE BASE

**Generated:** 2026-05-03
**Commit:** 5e32a5e
**Branch:** main

## OVERVIEW

Full-stack personal finance app. Go backend (Ent ORM + gqlgen GraphQL) serves a React 19 frontend (Vite + TanStack Router + Relay) via a single `/query` GraphQL endpoint. Multi-household, multi-currency.

## DESIGN CONTEXT

Use Astryx's default neutral theme and native component conventions. See [DESIGN.md](DESIGN.md) for UI guidance and [PRODUCT.md](PRODUCT.md) for product behavior. Preserve accessibility, privacy masking, exact monetary values, and confirmed-write behavior.

## STRUCTURE

```
corgimoney/
├── apps/api/             # Go module: cmd, internal, ent, gql, migrations
├── apps/web/             # React + Vite + Relay application
├── apps/marketing/       # Standalone React + Vite marketing site
├── assets/brand/         # Shared canonical brand artwork
├── contracts/graphql/   # Generated merged API schema
├── scripts/              # Cross-app codegen and local development
├── pnpm-workspace.yaml   # One TypeScript workspace and lockfile
├── justfile              # Cross-language commands
└── docker-compose.dev.yml
```

## WHERE TO LOOK

| Task                       | Location                                             | Notes                                           |
| -------------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| Add entity/field           | `apps/api/ent/schema/*.go`                                    | Run `just codegen` after                        |
| Add GraphQL query/mutation | `apps/api/gql/query.graphql` or `apps/api/gql/mutation.graphql`        | Run `just codegen` then `just relay`            |
| Write resolver logic       | `apps/api/gql/*_resolvers.go`                                 | See `apps/api/gql/AGENTS.md`                             |
| Add frontend route         | `apps/web/src/routes/`                                    | TanStack Router file-based routing              |
| Add frontend component     | Route: `-components/`, Shared: `apps/web/src/components/` | See `apps/web/AGENTS.md`                             |
| Add custom hook            | `apps/web/src/hooks/`                                     | Context+Relay fragment pattern                  |
| Add utility                | `apps/web/src/lib/`                                       | Direct imports, no barrel files (except relay/) |
| Modify auth flow           | `apps/api/cmd/server/auth/` + `apps/api/cmd/server/main.go`            | JWT + Goth OAuth                                |
| Database migration         | `just migrate <name>` then `just migrate-hash`       | Atlas-managed                                   |
| Environment vars           | `apps/api/.env` (backend), `apps/web/.env` (frontend)              | See `.env.example` files                        |

## ENTITIES (ent/schema/)

| Entity                | Key Fields                               | Relationships                                                          |
| --------------------- | ---------------------------------------- | ---------------------------------------------------------------------- |
| User                  | email, name                              | Households (via UserHousehold junction), UserKeys (OAuth)              |
| Household             | name, locale, is_demo                    | Accounts, Transactions, Investments, Categories, Currencies, Snapshots |
| Account               | name, type, balance, category, icon      | Household, User, Currency, Investments                                 |
| Transaction           | description, datetime, category          | Household, Entries (money movements), InvestmentLots                   |
| Investment            | name, type, symbol, amount, quote, value | Account, Currency, Lots                                                |
| RecurringSubscription | name, interval, cost, active             | Household, User, Currency                                              |
| Snapshot              | note                                     | Entries (balance by type), Rates (FX at snapshot time)                 |

Privacy rules (`apps/api/ent/rules/privacy.go`) enforce access control: `FilterByHousehold`, `FilterMemberHousehold`, `FilterAdminHousehold`, `FilterOwner`, `FilterMe`, `FilterMeOrCoMember`, `FilterAdminOfTargetHousehold`, `BlockDemoHouseholdMutation`, `AllowPrivacyBypass`. Beyond the 7 top-level entities above, `apps/api/ent/schema/` also defines junction/value types: `UserKey`, `UserHousehold`, `HouseholdCurrency`, `HouseholdRate`, `TransactionCategory`, `TransactionEntry`, `InvestmentLot`, `SnapshotEntry`, `SnapshotRate`.

## CONVENTIONS

- **No semicolons** in TypeScript/JSX (Prettier enforced)
- **Single quotes** for strings
- **Trailing commas** everywhere
- **Unused vars** must be prefixed with `_`
- **Path alias**: `@/` maps to `apps/web/src/`
- **Icons**: Lucide (`lucide-react`)
- **UI components**: Astryx with the default neutral theme
- **Data fetching**: Relay only (no REST, no Apollo, no TanStack Query)
- **Routing**: TanStack Router only (not React Router)
- **Decimal fields**: PostgreSQL `numeric(36,18)` for money
- **GraphQL IDs**: `IntID` (Go int, not string)
- **Auth headers**: `Authorization: Bearer <jwt>`, `X-Household-ID`, `X-Display-Currency-ID`
- **Generated code**: Never edit files in `__generated__/`, `apps/api/ent/*.go` (except `apps/api/ent/schema/`), `apps/api/gql/generated.go`, `apps/api/gql/ent.graphql`, `contracts/graphql/schema.graphql`, `routeTree.gen.ts`

## ANTI-PATTERNS (THIS PROJECT)

- Do NOT edit generated files (Ent, gqlgen, Relay compiler output)
- Do NOT hardcode database connection strings (migration generation requires `MIGRATION_DATABASE_URL`)
- Do NOT use React Server Components (RSC disabled: `rsc: false`)
- Do NOT use `as any` or `@ts-ignore` (strict TypeScript)
- Do NOT add barrel files (direct imports preferred, except `lib/relay/`)
- Do NOT use Apollo/SWR/fetch for data fetching (Relay only)

## CODEGEN PIPELINE

```
ent/schema/*.go
  → go generate . (ent codegen + entgql)
    → ent/*.go (ORM)
    → gql/ent.graphql (auto-generated schema)
      → scripts/merge-graphql.js
        → contracts/graphql/schema.graphql (merged schema)
          → relay-compiler
            → **/__generated__/*.graphql.ts (Relay artifacts)
```

After modifying schemas: `just codegen` → `just relay`
During development: `just dev` watches and auto-runs merge + relay-compiler.

## COMMANDS

```bash
# Setup
mise install                     # Install all tools (Go, Node, pnpm, etc.)
just install-web                 # Install frontend dependencies
just compose up                  # Start PostgreSQL + Redis + Frankfurter

# Development
just server                      # Go server with hot-reload (air), port 3000
just web                         # Vite dev server, port 5173
just dev                         # Watch: merge-graphql + relay-compiler
just worktree-dev                # Shared infra + full app on worktree-specific ports
just worktree-ready              # Wait for this worktree's app to become ready
just worktree-url                # Print this worktree's frontend URL

# Code generation
just codegen                     # Ent + gqlgen
just relay                       # Relay compiler (one-shot)

# Database
just migrate <name>              # Create new migration
just migrate-hash                # Hash migrations with Atlas

# Quality
cd web && pnpm check             # Prettier + ESLint + TSC
cd web && pnpm test              # Vitest
```

## LOCAL PREVIEW

For browser verification from any checkout or Codex worktree:

1. Run `just worktree-dev` in a long-running terminal session.
2. Wait for the command to print `READY`, or run `just worktree-ready` from another terminal.
3. Read the exact frontend URL with `just worktree-url` and open it in the browser.
4. Use the local development login when authentication is required.

Each worktree gets stable, independent frontend and backend ports. PostgreSQL, Redis, and
Frankfurter are shared through the `corgimoney` Docker Compose project. Do not assume
ports 3000 or 5173, and do not start a second app process outside `just worktree-dev`.

## TECH STACK

| Layer          | Technology                | Version  |
| -------------- | ------------------------- | -------- |
| Language (BE)  | Go                        | 1.26.2   |
| ORM            | Ent                       | 0.14.5   |
| GraphQL (BE)   | gqlgen                    | 0.17.86  |
| HTTP Router    | Chi v5                    | 5.2.4    |
| Auth           | JWT + Goth (Google OAuth) | —        |
| Database       | PostgreSQL 17             | —        |
| Cache          | Redis 8.2                 | —        |
| Language (FE)  | TypeScript                | 5.9.3    |
| Framework (FE) | React                     | 19.2.5   |
| Build          | Vite                      | 7.3.2    |
| Routing        | TanStack Router           | 1.168.24 |
| Data           | Relay                     | 20.1.1   |
| Styling        | Tailwind CSS              | 4.2.4    |
| UI Kit         | Astryx                    | 0.7.11   |
| Testing        | Vitest + Testing Library  | 3.2.4    |
| Tool Manager   | mise                      | —        |
| Task Runner    | just                      | —        |

## NOTES

- Server runs migrations + seeds demo data on startup in dev mode (`!cfg.IsProd`)
- `contracts/graphql/schema.graphql` is auto-merged from `apps/api/gql/*.graphql` files via `scripts/merge-graphql.js` — never edit directly
- React Compiler (`babel-plugin-react-compiler`) is enabled — manual `memo()`/`useMemo()` rarely needed
- Frontend uses `ky` HTTP client (not `fetch`) inside `apps/web/src/environment.ts` for the GraphQL transport. App code never calls `ky` or `fetch` directly — Relay only.
- Data invalidation: Relay `useSubscribeToInvalidationState` + `invalidateRecord()` on the household record (no GraphQL subscriptions, no WebSocket)
- Observability: Sentry (BE + FE) + OpenTelemetry tracing on the GraphQL handler (`gqlgen-opentelemetry` + Sentry OTel span processor). `SENTRY_DSN` / `VITE_SENTRY_DSN` env vars.
- Rate limiting: `httprate.LimitByIP(100, time.Minute)` on all routes (Chi middleware)
- Market data: EODHD provider when `EODHD_API_KEY` is set, otherwise Yahoo Finance fallback (see `apps/api/internal/market`)
- Dev login shortcut: `/auth/local/callback` issues a JWT for `joey@corgimoney.com` when `!cfg.IsProd` (uses `PrivacyBypass` context)
- Tests: 3 Go test files in `apps/api/gql/` (member mutations, aggregations, view-user resolvers) + `apps/api/ent/rules/privacy_test.go`. Frontend: Vitest configured, minimal coverage today (`apps/web/src/lib/date-range.test.ts`).
- CI (`.github/workflows/ci.yml`): frontend Vitest + Prettier + ESLint + TSC + Vite build, server `golangci-lint v2.11.4` + `go mod tidy` + `go build ./...`
- Not implemented (by design today): GraphQL subscriptions, WebSocket/SSE push, background job queue, cron jobs, feature flags, A/B tests
- `apps/web/src/components/ui/icons-data.ts` is 17k lines of icon metadata — expected, not a bug
- Migration generation requires `MIGRATION_DATABASE_URL` pointing at a dedicated disposable PostgreSQL database. Never use the application database for Atlas replay.

## Monorepo operations

Run Go commands from `apps/api`. Run `pnpm install` at the repository root.
`just generate` runs backend codegen, schema merging, and Relay in order.
Deployment configurations live with each app. Read `docs/monorepo.md` before
changing Railway settings or deploying this migration. Native iOS is future work.
