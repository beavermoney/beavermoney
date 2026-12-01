# Corgi Money rebrand checklist

Updated: 2026-12-01. Target name: **Corgi Money**. Code identifier: `corgimoney`.
Target domain: **corgimoney.com**.

This work is based on fetched `origin/main` at `643cbe5` (Astryx), on branch
`chore/corgimoney-rebrand`. It does not deploy, rename remote resources, or alter
existing financial records. The earlier attempt from stale local main is isolated
on `chore/corgimoney-rebrand-old-base`; do not merge that branch.

## Implemented

- [x] Public header, landing page, onboarding, startup/loading screen, document
      title, accessibility labels, metadata, and installable-app name.
- [x] English and Simplified Chinese catalogs, including removal of dam metaphors.
- [x] User-provided transparent Corgi mascot and solid avatar; old logo PNG/SVG removed.
- [x] Favicon ICO, 16/32 px favicons, Apple touch icon, and Android 192/512 px icons
      from `favicon_io (1).zip`. Retained `/manifest.json` with populated Corgi names,
      start URL, scope, and icon paths rather than the ZIP's blank app names.
- [x] Root/frontend package names, Go module/imports (`corgimoney.com`), schema
      mixin aliases, tracing service name, and regenerated Ent/gqlgen artifacts.
- [x] README, product/design documentation, agent guidance, and current docs.
- [x] Disposable CI fixture database renamed to `corgi_review_compat_test`, including
      workflow, setup guard, SQL guard, and instructions.
- [x] New browser keys use `corgi-`; startup migrates old same-origin language,
      week-start, keypad, and session view settings without overwriting newer values.
      Existing history entries remain readable through a legacy fallback.

## Remaining source references (intentional compatibility)

| Item                             | Current locations                                                                                                          | Completion condition                                                                                                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Railway PR origins               | `cmd/server/main.go`                                                                                                       | Rename preview services, verify OAuth/CORS, then replace the old PR hostname pattern.                                                                                               |
| Shared Docker project/database   | `docker-compose.dev.yml`, `justfile`, `scripts/dev-worktree.sh`, `.env.example`, `AGENTS.md`, `scripts/fixtures/README.md` | Back up and migrate existing local data/volumes before renaming `beavermoney`. Merely changing the project name creates a different volume set.                                     |
| Migration scratch database       | `ent/migrate/main.go`                                                                                                      | Rename/provision the scratch DB, preferably replacing the hardcoded DSN with explicit configuration.                                                                                |
| Example bucket                   | `.env.example`                                                                                                             | Rename/provision the actual bucket and update configuration before changing its example.                                                                                            |
| Local development login identity | `cmd/server/main.go`, `internal/seed/local.go`, `AGENTS.md`                                                                | Migrate the existing `joey@beavermoney.app` user's email in place, keeping its ID/households, then update lookup and seed together. Blind replacement would create a separate user. |
| Browser upgrade compatibility    | `web/src/lib/migrate-brand-storage.ts`, its test, `web/src/lib/history-view-key.ts`                                        | Remove old-key migration and history fallback after the supported upgrade window; never discard existing preferences silently.                                                      |
| Historical evidence paths        | `docs/implementation/manual-review-status.md`                                                                              | Preserve as historical evidence, or relocate the referenced artifacts and update their paths together.                                                                              |

## External migration (owner follow-up)

- [ ] Provision DNS/TLS and hosting for `corgimoney.com`; update backend `WEB_URL`,
      frontend API URL, origin allowlists, deployment environment variables and secrets.
- [ ] Update Google OAuth consent-screen name/logo/domain, authorized origins, and
      callback URLs. Test sign-in, logout, and household access on the new origin.
- [ ] Set up old-domain redirects after testing the new deployment. Plan for
      reauthentication: browser local/session storage does not move across domains.
- [x] Transfer all six source repositories to `corgimoney` and update the app remote/link.
      The app now resolves to `corgimoney/corgimoney` after an external rename.
      This migration did not rename, delete, or modify the pre-existing private repo.
- [x] Publish `github.com/corgimoney/finance-go` v0.1.4 and update app imports/checksums.
- [ ] Audit remaining repo description/homepage,
      badges, release labels, and any CI/container registry paths that still use the old name.
- [ ] Rename deployment projects/services (including Railway/Cloudflare resources
      in other branches), preview URLs, monitoring/Sentry projects, dashboards, and alerts.
- [ ] Audit real database names, Redis namespaces, storage buckets, backup jobs,
      email sender/support addresses, and third-party account names before renaming.
- [ ] Update Discord/community branding and any other external profiles.
- [ ] Review/refresh README screenshots in `docs/screenshots/` against the current
      Astryx app; image content is not covered by a text search.
- [ ] Rename local workspace folders and app project entries only after active
      worktrees/processes are accounted for. The existing separate Corgi Money project
      must not be overwritten.
- [ ] Audit and port the rename to other active branches and untracked prototypes,
      especially the primary checkout's Capacitor/iOS files and older storage hooks.
- [ ] Refresh installed PWAs/bookmarks/cached icons on target devices. Test icons,
      English/Chinese copy, theme switching, and auth after deployment.
- [x] Initial rebrand merged as `f025f7b` (PR #315), with main CI and both Railway
      deployments successful on 2026-12-01.

## Verification

- Passed: Ent/gqlgen generation and Relay compilation.
- Passed: TypeScript, ESLint, changed-file Prettier checks, and production build.
- Passed: all 289 frontend tests across 53 files, including storage migration.
- Passed: Go tests and build using `env -u GOROOT GOTOOLCHAIN=go1.26.8`.
- Passed: renamed disposable PostgreSQL fixture bootstrap and targeted snapshot
  compatibility/database-guard tests against `corgi_review_compat_test` before retaining the original fixture name
  for release; the source and CI guards now consistently use `beaver_review_compat_test`.
- Passed: Astryx doctor, 12 passes, 0 failures; one existing source-style warning
  (298 findings across the application).
- Visually checked: current Astryx landing page on desktop, mobile login,
  English/Chinese switching and copy, Corgi header, and startup screen in dark mode.
- Still to verify: full authenticated workflows and light-mode/device-installed PWA
  appearance after deployment. No deployment is implied.

Local preview: `http://localhost:3752`, using isolated `corgi_rebrand_preview`.
Initial empty-database development seeding hit an existing household-context
privacy error; a restart brought the server up after it detected the created seed
user. Do not treat this partial preview seed as complete financial test data.
The separate CI fixture tests above succeeded independently.

Re-run this inventory after each external migration (remaining compatibility rows
above and this checklist itself will match):

```sh
git grep -ni -E 'beaver|build your dam|筑坝|水坝' -- ':!docs/rebrand-checklist.md'
```

Do not rewrite historical SQL migrations or erase Git history to hide the old name.

## GitHub organization migration

All six repositories were transferred (not copied), preserving GitHub history and
redirects: `beavermoney`, `finance-go`, `ent`, `frankfurter`, `playground`, `.github`.
Their canonical owner is now `corgimoney`. The old organization is empty.
The pre-existing private repository was not modified by this migration.
After the transfer to `corgimoney/beavermoney`, GitHub reported an external rename
to `corgimoney/corgimoney` (same app repository ID: `748266440`).
The old private repository's current location has not been verified.

- `finance-go` v0.1.4 uses the new module path. Serial mock-backed tests and build passed.
- Planning docs and the Frankfurter CI badge now use Corgi naming/links.
- Upstream Ent/Frankfurter names and legal copyright notices remain intact.
- Railway Web, Server, and Frankfurter now follow the new repository owner.
  All three source-switch deployments succeeded on 2026-12-01.
- Frankfurter CI passed for its updated repository badge.
- Old release tags retain their historical module declarations; consumers should
  explicitly upgrade to the new finance-go path and v0.1.4.
