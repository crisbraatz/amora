# ADR c4m9: Three-Tier Private Skill Architecture with Surface-Selective Resolution

- **Status**: Accepted
- **Date**: 2027-01-02

## Context

Exposing dozens of engineering skills directly in AI assistant skill directories pollutes user autocomplete, inflates prompt context in unrelated conversations, allows out-of-workflow manual invocation, and risks orchestration conflicts when third-party skills include their own stop-and-ask rules.

## Decision

- Keep **all** skills strictly private to Amora's engine:
  - **Level 1**: 17 curated, technology-agnostic domains stored only in `~/.amora/skills/level-1/` (never copied into project repositories).
  - **Level 2**: Project stack and code-style skills curated via the private `skill-architect` engine, mirrored verbatim (including `upstream/`) in both `<repo>/.amora/skills/level-2/` and the 30-day global cache `~/.amora/catalog/level-2/`.
  - **Level 3**: Living business-domain Markdown pages stored exclusively in `<repo>/.amora/skills/level-3/business-domain/`, indexed locally via disposable SQLite3 FTS5 under `~/.amora/cache/<project-id>/`.
- AI adapters register **only** the 13 explicit `/amora*` command entrypoints — zero internal skills and zero auto-dispatch between commands.
- `amora-core context resolve` selects the exact Level 1/2/3 module paths needed for the current project surface (`web`, `mobile-native`, `desktop`, `cli`, `script`, `api`, `library`) and task.

## Consequences

- Zero skill clutter or accidental activation outside Amora workflows.
- High aesthetic and technical quality (anti-AI-slop UI craft and motion load only for graphical surfaces; CLI ergonomics load only for terminal surfaces).
- Amora retains 100% control over interviews, approval gates, waves, and verification.
