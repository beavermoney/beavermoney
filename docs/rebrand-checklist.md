# Corgi Money rebrand checklist

Updated: 2026-12-01. Product: **Corgi Money**. Identifier: `corgimoney`.
Production: **https://corgimoney.com** and **https://api.corgimoney.com**.
Repository: **https://github.com/corgimoney/corgimoney**.

## Completed

- [x] Astryx app copy, English/Chinese catalogs, loading screen, title, metadata,
      manifest, mascot, avatar and favicon set.
- [x] Package names, Go module (`corgimoney.com`), generated imports and current docs.
- [x] All six GitHub repositories transferred; app repository renamed by the owner.
- [x] Finance module published as `github.com/corgimoney/finance-go` v0.1.4.
- [x] Railway source repositories updated; rebrand and organization migration
      merged in PRs #315/#316, with successful main CI and production deployments.
- [x] New domains and TLS; Google sign-in starts at the new API and uses
      `https://api.corgimoney.com/auth/google/callback`. Browser verification passed.
- [x] Existing-user sign-in, household access, logout and device checks confirmed
      working by the owner.
- [x] Local Docker Compose project, application/scratch database names and example
      bucket renamed. Existing local data copied with offline rollback backups.
- [x] Development login renamed to `joey@corgimoney.com` in place, preserving IDs.
      Startup compatibility migration fails on conflicting identities rather than
      merging users. Regression test covers repeatability and ID preservation.
- [x] Disposable CI database, workflow and fixture guards consistently use
      `corgi_review_compat_test`.
- [x] Preview OAuth allowlist uses Corgi Railway PR hostnames.
- [x] Migration generation requires explicit `MIGRATION_DATABASE_URL`; removed
      the hardcoded old scratch-database connection.
- [x] README screenshots refreshed from the current app with an isolated sample
      household; obsolete screenshots removed from the current tree.
- [x] Unfinished local Capacitor/iOS prototype renamed to `com.corgimoney.preview`
      / `Corgi Money Preview`. Preference hooks write Corgi keys with legacy reads.
- [x] Local workspace moved to `~/src/github.com/corgimoney-workspaces/`, with
      primary checkout `corgimoney/`. Git worktree links repaired. Old-path symlinks
      retain compatibility with existing tools and chat project entries.
- [x] Reviewed open PRs: only dependency updates remain; historical feature branches
      must merge current main before reuse. Their history is not rewritten.

## Owner decisions

- Old-domain redirects: explicitly declined; old URLs may return 404.
- External profiles, Google branding, Discord, support addresses and third-party
  dashboards: owner will handle. No outstanding request for agent changes there.
- Login and installed-device checks: confirmed complete by the owner.

## Deliberately retained compatibility and history

These references are not active product branding and must not be blindly replaced:

- Old browser preference/history keys, plus their regression tests, permit upgrades
  without losing settings.
- The old development email appears only in its compatibility migration/test.
- Historical evidence paths in `docs/implementation/manual-review-status.md` remain
  accurate references to their original artifacts.
- Old Git commits, release tags, historical branches and upstream legal notices
  retain their original text. The stale rebrand branch is not a release base.
- Offline original Docker volumes and private migration backups retain rollback
  evidence. Old workspace paths exist only as compatibility symlinks.

See [local migration notes](local-rebrand-migration.md) for setup and rollback
context. Production financial data, identity IDs and household links are unchanged.

## Verification for cleanup

- Go package tests/build and PostgreSQL identity-migration regression.
- Updated screenshots inspected against the local Astryx sample household.
- CI checks the renamed disposable fixture against the real migration chain.
- Release status is recorded by the cleanup pull request and its main CI run.

Inventory current references:

```sh
git grep -ni -E 'beaver|build your dam|筑坝|水坝' -- ':!docs/rebrand-checklist.md'
```
