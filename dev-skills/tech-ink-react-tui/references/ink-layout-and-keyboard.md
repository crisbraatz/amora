# Ink 8 Layout, Keyboard Input & Terminal Lifecycle

## Core Layout Model (Yoga Flexbox)

- Every `<Box>` is a Flexbox container (`flexDirection`, `justifyContent`, `alignItems`, `flexGrow`, `gap`, `padding`, `borderStyle`, `borderColor`).
- Every piece of rendered text MUST live inside `<Text>` (`color`, `backgroundColor`, `bold`, `dimColor`, `wrap="truncate"`). Never place raw strings directly inside `<Box>`.
- Use `useStdout()` to read live terminal dimensions (`stdout.columns`, `stdout.rows`) and subscribe to `stdout.on("resize", ...)` so full-screen layouts stay bounded to the current viewport height and never overflow into scrollback.

## Keyboard Navigation & Focus

- Use `useInput((input, key) => ...)` with `{ isActive }` to scope keyboard handling cleanly per active tab or confirmation dialog.
- Standard navigation bindings:
  - `key.tab` / `key.leftArrow` / `key.rightArrow` for switching tabs or horizontal action buttons.
  - `key.upArrow` / `key.downArrow` for moving selection within lists.
  - `key.return` for triggering the selected action.
  - `key.escape` for cancelling confirmations or returning to the main tab.
  - `input === "q"` or `key.ctrl && input === "c"` for clean exit via `useApp().exit()`.
- Never rely on mouse input for any workflow; every screen must be 100% keyboard-operable.

## Alternate Screen Lifecycle

- Before calling `render(<App />)` in an interactive TTY (`process.stdout.isTTY && process.stdin.isTTY`), enter the alternate screen buffer (`\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H`).
- Always restore the cursor and primary screen buffer (`\x1b[?25h\x1b[?1049l`) in a `finally` block after `await waitUntilExit()` as well as on `SIGINT` / `SIGTERM`, leaving zero scrollback residue.
- Pass `exitOnCtrlC: true` (or handle `Ctrl+C` explicitly) so users can never become trapped inside raw mode.
