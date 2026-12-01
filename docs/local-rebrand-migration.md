# Local Corgi Money migration

New checkouts use Docker Compose project `corgimoney`, PostgreSQL database
`corgimoney`, and development identity `joey@corgimoney.com`.

## Existing checkouts

Before starting the new stack, stop old development servers and back up PostgreSQL.
Do not just start another Compose project: its default volume would be empty.

1. Export the old cluster with `pg_dumpall` and stop the old Compose services.
2. Copy the stopped PostgreSQL volume to `corgimoney_pgdata`, preserving ownership
   and permissions. Keep the original volume offline as rollback evidence.
3. Start `docker compose -p corgimoney -f docker-compose.dev.yml up -d`.
4. Connect to the `postgres` maintenance database and rename the old application
   database to `corgimoney`. Rename scratch databases separately; never overwrite
   a database when the destination name exists.
5. Update local `.env` connection URLs. The development seed migrates the old login
   email in place, preserving user ID, household memberships and financial data.
   A conflicting destination email fails rather than silently merging accounts.
6. Merge current `main` into a feature branch before restarting it. Historical
   branches retain old code; do not run their old Compose commands against the
   migrated stack. Do not rewrite or force-push their history to hide branding.

`MIGRATION_DATABASE_URL` is required for `just migrate`. It must name a dedicated
**disposable** database, such as `corgimoney-migration`; Atlas replays migrations
there. It must never point at the application or production database.

## Completed workstation migration, 2026-12-01

- New Compose stack and PostgreSQL volume use `corgimoney` names.
- Application/scratch databases renamed; name collisions kept under distinct
  `corgi_legacy_*` names, without dropping data.
- Local environment connection URLs updated.
- Seeded users renamed in place; a regression test verifies stable IDs and
  repeatability inside a rolled-back disposable PostgreSQL transaction.
- Previous containers are stopped and named `corgimoney-backup-*`; their original
  volume remains an offline rollback backup. No production data was renamed.
- SQL backup, database-name mapping and original prototype/environment files are
  under `~/corgimoney-migration-backup/` (private, not committed).
- The unfinished Capacitor/iOS prototype now uses `com.corgimoney.preview` and
  `Corgi Money Preview`. Its preference hooks read old keys for compatibility but
  write new keys. It remains unfinished and untracked, outside the release.

The workspace now lives at `~/src/github.com/corgimoney-workspaces/`. The primary
checkout is `corgimoney/`; old paths are compatibility symlinks. All existing
worktree repositories resolve successfully. The separate existing
`~/src/github.com/corgimoney` project was left untouched.
