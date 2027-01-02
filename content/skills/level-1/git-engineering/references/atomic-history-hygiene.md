# Atomic Commit and History Hygiene (`git-commit`)

Actionable guidance synthesized from the official Git `git-commit` manual.

## Core Rules

1. **Commit Cohesive, Atomic Units**: Each commit should represent one logical, self-contained change that builds cleanly and passes tests; never mix unrelated refactors, formatting sweeps, and feature code in one commit.
2. **Stage Explicitly, Never Blindly**: Inspect `git status` and `git diff` before staging so untracked temporary files, build outputs, local caches, or secrets never enter history.
3. **Commit Only Final Concrete Artifacts**: Never commit temporary session checkpoints, scratch experiments, discarded theories, or half-finished drafts into the project repository.
4. **Avoid Destructive History Rewrites on Shared Branches**: Never force-push or rewrite commits already integrated into shared main branches.
