# POSIX `sh` Portability

Actionable guidance synthesized from the official POSIX.1-2024 (IEEE Std 1003.1) Shell Command Language specification.

## Core Rules

1. **Target `#!/bin/sh` Strictly for Cross-Unix Installers**: Do not rely on Bash-only extensions (`[[ ... ]]`, arrays, `local`, `set -o pipefail`, `source`, process substitution `<(...)`, or `echo -e`) in `install.sh` so the installer works identically across `dash`, `ash`, macOS `/bin/sh`, and Linux distributions.
2. **Enable Safe Execution Flags**: Start POSIX scripts with `set -eu` so failing commands and unset variables abort immediately instead of continuing in a half-installed state.
3. **Quote Every Variable Expansion**: Always double-quote parameter expansions (`"$var"`, `"$1"`, `"$(cmd)"`) to prevent word splitting and pathname globbing on paths containing spaces or metacharacters.
4. **Use Portable Builtins and Commands**:
   - Prefer `printf '%s\n' "$msg"` over `echo` (whose flag and backslash behavior varies across implementations).
   - Prefer `command -v tool >/dev/null 2>&1` over `which` for checking executable availability.
   - Use `[ "$a" = "$b" ]` (single `=`) instead of `==`.
5. **Use `$(...)` for Command Substitution**: Never use legacy backticks; `$(...)` nests cleanly and handles quoting predictably.
6. **Handle Cleanup with `trap`**: Register temporary directory cleanup via `trap cleanup EXIT INT TERM` using a dedicated function that guards empty paths before deleting temporary staging files.
7. **Return Explicit Exit Codes**: End functions and scripts with explicit POSIX exit statuses (`0` success, non-zero on failure) and direct all diagnostic/error messages to `stderr` (`>&2`).
