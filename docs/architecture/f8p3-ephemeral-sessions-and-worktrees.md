# ADR f8p3: Ephemeral Global Sessions, Isolated Worktrees, and Concrete-Only Repositories

- **Status**: Accepted
- **Date**: 2027-01-02

## Context

Users run multiple concurrent features across multiple AI assistants and expect clean repositories without leftover planning drafts, discarded hypotheses, or merge collisions when parallel sessions finish.

## Decision

- Store active sessions, checkpoints, `plan.md`, `tasks.json`, and 8 KB-capped `handoff.md` exclusively under `~/.amora/sessions/<project-id>/<session-id>/` and isolate worktrees under `~/.amora/worktrees/<project-id>/<session-id>/`.
- Protect cross-AI resumption with atomic `claim-once` ownership (with explicit force-takeover recovery if a prior harness crashed).
- Delete both the session directory and the git worktree immediately upon completion or cancellation — zero residual session history in `~/.amora/`.
- Block Amora CLI self-updates (Update tab in `amora`) whenever any open session exists, guaranteeing L1 consistency without maintaining legacy L1 archive snapshots.
- Prefix modular repository artifacts (`.amora/backlog/{tasks,features}/`, Level 3 `references/features/`, and ADRs) with short non-sequential IDs (`[a-z0-9]{4}`) to eliminate parallel merge conflicts, and sync/rebase against the base branch before finishing.

## Consequences

- Project repositories contain only concrete, verified final outcomes.
- Parallel sessions in two AI windows operate safely without colliding in git checkouts or backlog/L3 filenames.
- Self-updates remain atomic and simple because no open session can straddle two Amora versions.
