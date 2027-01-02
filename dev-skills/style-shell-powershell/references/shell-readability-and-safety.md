# Shell Readability and Defensive Safety

Actionable guidance synthesized from the Google Shell Style Guide.

## Core Rules

1. **Structure Scripts Around `main "$@"`**: Encapsulate all logic in small, single-purpose functions and invoke `main "$@"` as the final statement so partially downloaded scripts never execute truncated commands when piped.
2. **Route All Errors to `stderr`**: Create concise helper functions (`log_info`, `log_warn`, `log_error`) that write errors and progress diagnostics to `stderr`, keeping `stdout` clean for machine-readable output when needed.
3. **Prefer Explicit Naming & Constants**: Use `UPPER_SNAKE_CASE` for exported or read-only top-level constants (`readonly AMORA_HOME=...`) and `lower_snake_case` for functions and script-scoped variables.
4. **Guard Destructive Operations**: Validate target variables are non-empty and point to expected staging/install directories before removing or overwriting files. Always pass `--` before variable paths when calling utilities that accept options.
5. **Verify Downloads Before Extracting**: Download release artifacts and checksum manifests into a private `mktemp -d` directory, verify exact SHA-256 digests (`sha256sum` or `shasum -a 256`), and swap installed files atomically only after verification passes.
6. **Keep Pipelines and Conditionals Readable**: Wrap lines at 80–100 characters, indent consistently with 2 spaces, and avoid clever nested one-liners where an explicit `if`/`then`/`fi` block is clearer.
7. **Lint with ShellCheck**: Run `shellcheck -s sh` against every POSIX installer script and treat every warning as a blocking error (zero unjustified `# shellcheck disable=` directives).
