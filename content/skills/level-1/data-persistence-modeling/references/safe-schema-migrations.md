# Evolutionary Schema Migrations

Actionable guidance synthesized from Martin Fowler & Pramod Sadalage's Evolutionary Database Design.

## Core Rules

1. **Version Every Schema Change**: Store all schema and data migrations in version control as ordered, idempotent, reviewable scripts rather than manual ad-hoc edits.
2. **Use Expand-and-Contract for Zero-Downtime Changes**:
   - **Expand**: add new columns/fields/tables alongside legacy ones while dual-writing or supporting both shapes.
   - **Migrate**: backfill existing data safely in bounded batches with verification.
   - **Contract**: remove obsolete columns/fields only after all running code stops reading them.
3. **Make Migrations Safe to Test and Recover**: Run migrations automatically against ephemeral test databases/fixtures in CI; back up or snapshot before irreversible destructive drops, and explicitly document rollback or forward-fix paths.
4. **Separate Structural DDL from Heavy Data Backfills**: Keep schema changes fast and lock-minimal; run large backfills incrementally without blocking live traffic.
