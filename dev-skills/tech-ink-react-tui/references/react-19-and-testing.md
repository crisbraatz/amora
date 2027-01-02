# React 19 State Patterns & Headless TUI Testing

## React 19 Patterns in Ink

- Keep async side effects (`preflight`, `doctor`, `update`, `uninstall`) isolated in pure TypeScript modules returning typed data structures; call them inside `useEffect` or explicit `useCallback` action handlers with cancellation guards (`let active = true; return () => { active = false; }`).
- Avoid unnecessary full-tree re-renders: store current tab index, selected item index, busy flag, and structured results in focused `useState` slices and derive labels with `useMemo`.
- Keep all business logic injectable via props (`services` / callbacks) so UI tests run 100% offline, deterministically, and without touching real system directories.

## Headless Testing with `ink-testing-library`

- Use `render(<App {...props} />)` from `ink-testing-library` inside Node's native `node:test` runner.
- Inspect rendered terminal frames via `lastFrame()` (strip ANSI escape codes when asserting plain text so assertions remain resilient across color modes).
- Simulate user keystrokes deterministically with `stdin.write(...)`:
  - Tab: `"\t"`
  - Shift+Tab: `"\u001B[Z"`
  - Arrow keys: Up `"\u001B[A"`, Down `"\u001B[B"`, Right `"\u001B[C"`, Left `"\u001B[D"`
  - Enter: `"\r"`, Escape: `"\u001B"`, Quit: `"q"`
- Always await microtasks/timers cleanly after `stdin.write` and call `unmount()` in `finally` to prevent open handles in `node:test`.
