# EditorConfig and Zero-Warning Repo Hygiene

Actionable guidance synthesized from the official EditorConfig Specification.

## Core Rules

1. **Ship `.editorconfig` in Every Repository**: Set `root = true` and define baseline defaults across every editor and OS:
   ```ini
   root = true

   [*]
   charset = utf-8
   end_of_line = lf
   insert_final_newline = true
   trim_trailing_whitespace = true
   indent_style = space
   indent_size = 2

   [*.md]
   trim_trailing_whitespace = false

   [*.py]
   indent_size = 4

   [*.{ps1,cmd,bat}]
   end_of_line = crlf
   ```
2. **Enforce Warnings as Errors Across All Toolchains**: Configure compilers, type-checkers, linters, and format checks to fail with non-zero exit codes on any warning (`--max-warnings=0`, `-Werror`, `python3 -W error`, `TreatWarningsAsErrors`, ShellCheck/PSScriptAnalyzer strict gates).
3. **Keep Ignore Rules Explicit (`.gitignore`)**: Ignore build outputs, dependency caches, OS junk (`.DS_Store`, `Thumbs.db`), bytecode (`__pycache__/`, `*.pyc`), local env files (`.env*`), and coverage directories from day one.
4. **Automate Local Verification Commands**: Provide a single deterministic verify entrypoint (e.g., `typecheck` + `lint` + `test`) that runs identically locally and in any CI pipeline.
