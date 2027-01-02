# Architectural Decision Records (ADRs)

Actionable guidance synthesized from `adr.github.io`.

## Core Rules

1. **Record Only Concrete, Accepted Decisions**: Write an ADR when a consequential architectural choice is finalized (e.g., persistence strategy, module boundaries, concurrency model, security boundary). Never commit abandoned hypotheses, temporary session debates, or reverted drafts.
2. **Keep Every ADR Concise and Scannable**:
   - **Title & Non-Sequential Short ID** (e.g., `f3b8-session-storage.md`)
   - **Status**: `Accepted` (or `Superseded by <id>`)
   - **Context**: Concrete problem and constraints driving the choice.
   - **Decision**: Clear statement of what was chosen.
   - **Consequences**: Honest trade-offs (benefits, costs, and follow-up obligations).
3. **Immutable History via Superseding**: When an architectural decision later changes, create a new ADR that supersedes the previous one and update the old ADR's status rather than rewriting history silently.
