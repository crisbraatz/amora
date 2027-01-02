# CLI and Script Ergonomics (`clig.dev`)

Actionable guidance synthesized from the Command Line Interface Guidelines (`clig.dev`).

## Core Rules

1. **Separate `stdout` and `stderr` Strictly**: Write primary command output (data, JSON, results) to `stdout`; write logs, progress indicators, warnings, and errors exclusively to `stderr` so commands compose cleanly in pipes.
2. **Return Meaningful Exit Codes**: Exit `0` on success and non-zero on failure (distinct codes for usage errors vs. runtime failures when helpful).
3. **Provide Crisp `--help` and `--version`**: Support `-h`/`--help` and `-v`/`--version` consistently. Lead help output with a one-line summary, concise usage syntax, and concrete examples.
4. **Write Actionable Error Messages**: State *what* failed, *why* (context/path/flag), and *what the user can do next* — never dump raw stack traces as the primary user message.
5. **Respect Non-Interactive & Terminal Environment Conventions**:
   - Disable prompts and spinners when `stdin`/`stdout` is not a TTY or `CI=true`.
   - Respect `NO_COLOR` and `TERM=dumb` by disabling ANSI colors.
   - Never accept secrets directly as positional CLI arguments (visible in process listings); read from environment variables, files, or `stdin`.
6. **Confirm Destructive Actions Safely**: Require explicit confirmation (or an explicit `--yes`/`--force` flag for scripts) before irreversible deletions, and show what will be affected.
