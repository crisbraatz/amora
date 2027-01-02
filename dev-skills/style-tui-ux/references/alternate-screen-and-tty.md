# Alternate Screen Buffer, Resize & Non-TTY Hygiene

## Alternate Screen & Cursor Safety (XTerm DECSET 1049)

- Enter alternate screen (`\x1b[?1049h`) and hide the blinking cursor (`\x1b[?25l`) only when both `stdin.isTTY` and `stdout.isTTY` are true.
- Guarantee restoration (`\x1b[?25h\x1b[?1049l`) on normal exit (`q`), `Ctrl+C` (`SIGINT`), `SIGTERM`, and uncaught errors so the user's shell prompt and scrollback history remain completely clean.

## Responsive Terminal Sizing

- Design primary views to remain readable and unclipped at the classic minimum `80x24` viewport while expanding cleanly to wide terminals (stacking panels vertically below ~88 columns and switching to two-column cards on wider screens).
- Keep the header, tab strip, and single-line keyboard shortcut footer pinned so the screen never scrolls past terminal height.

## Non-TTY & Pipe Degradation

- Check `process.stdout.isTTY && process.stdin.isTTY` before launching raw mode.
- When invoked outside an interactive TTY (pipes, logs, non-interactive CI), exit cleanly with a concise, single-screen plain-text message explaining that `amora` requires an interactive terminal (never hang waiting for stdin or emit raw ANSI control sequences).
