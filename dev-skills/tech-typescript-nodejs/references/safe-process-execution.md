# Safe Child Process Execution (`node:child_process`)

Actionable guidance synthesized from the official Node.js `child_process` documentation.

## Core Rules

1. **Default to `execFile` / `spawn` with `shell: false`**: Never construct shell command strings with `exec()` when invoking `git`, `python3`, `uv`, or system CLIs. Pass the executable and an explicit `string[]` argument array to `execFile` or `spawn` so untrusted paths, branch names, or user strings cannot trigger command injection.
2. **Windows `.cmd` / `.bat` Awareness**: On Windows, batch wrappers (`.cmd`/`.bat`) cannot run directly with `shell: false`; invoke the underlying executable (`node.exe`, `python.exe`, `git.exe`, `py.exe`) directly whenever possible, and strictly validate/allowlist executable paths before spawning.
3. **Enforce Explicit Timeouts and `maxBuffer`**: Always set `timeout` (milliseconds) and an appropriate `maxBuffer` on `execFile` calls, plus `killSignal: "SIGTERM"`, so hung subprocesses (e.g., network checks or stalled Git commands) cannot freeze the CLI or core engine.
4. **Control the Child Environment**: Pass an explicit `env` object rather than leaking unrelated secrets. Set `GIT_TERMINAL_PROMPT: "0"` for Git calls and `PYTHONDONTWRITEBYTECODE: "1"` for Python calls so background tools never block on interactive prompts or write stray `.pyc` files.
5. **Handle `error` and Non-Zero Exit Separately**: Always distinguish spawn failures (`ENOENT`, `EACCES`, `ETIMEDOUT`) from non-zero process exit codes. Capture both `stdout` and `stderr` as UTF-8 strings and surface actionable diagnostics.
6. **Prefer Streaming `spawn` for Large Output**: When output size may exceed a few megabytes, use `spawn` and collect bounded chunks rather than raising `maxBuffer` indefinitely.
7. **Cross-Platform Path & Signal Discipline**: Pass explicit `cwd` resolved via `node:path`, avoid platform-specific shell builtins, and ensure child processes are terminated cleanly on `SIGINT`/`SIGTERM`.
