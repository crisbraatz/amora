# Conventional Commits 1.0.0

Actionable guidance synthesized from the Conventional Commits 1.0.0 specification.

## Core Rules

1. **Structure**: `<type>[optional scope][!]: <imperative lowercase description>` followed optionally by a blank line, concise body explaining *why*, and structured footers.
2. **Standard Types**:
   - `feat`: new user-visible capability (correlates with SemVer MINOR).
   - `fix`: bug fix (correlates with SemVer PATCH).
   - `refactor`, `perf`, `test`, `docs`, `build`, `chore`, `style`: non-feature engineering work.
3. **Mark Breaking Changes Explicitly**: Append `!` before `:` (e.g., `feat(cli)!: remove legacy flag`) and/or include a `BREAKING CHANGE: <description>` footer (correlates with SemVer MAJOR).
4. **Keep Subject Lines Crisp**: Write in imperative English mood ("add", "fix", "remove"), <= 72 characters, with no trailing period.
