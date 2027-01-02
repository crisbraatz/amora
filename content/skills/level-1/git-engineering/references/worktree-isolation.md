# Git Worktree Isolation (`git-worktree`)

Actionable guidance synthesized from the official Git `git-worktree` manual.

## Core Rules

1. **Isolate Parallel Deliveries in Dedicated Worktrees**: Never share a single checkout across concurrent sessions. Create a dedicated worktree and branch per feature/fix/task so working trees, indexes, and builds stay 100% isolated.
2. **Respect Branch Uniqueness**: Git prohibits checking out the same branch in two worktrees simultaneously; assign each active session a unique branch name.
3. **Sync Against Base Before Integrating**: Before merging or pushing a finished worktree branch, fetch/inspect the base branch, rebase or merge cleanly inside the isolated worktree, and re-run verification gates if the base advanced.
4. **Clean Up Deterministically**: Remove worktrees cleanly with `git worktree remove` once the session finishes or is cancelled, and run `git worktree prune` during diagnostics to clear metadata from crashed or manually deleted directories.
