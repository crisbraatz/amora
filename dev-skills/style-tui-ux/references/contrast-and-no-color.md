# Terminal Contrast, Legibility & NO_COLOR Compliance

## Strict `NO_COLOR` Compliance

- Check `process.env["NO_COLOR"]` (when defined and non-empty string, per `no-color.org`): disable all ANSI foreground/background color styling and rely on bold/underline/symbols (`>`, `[OK]`, `[FAIL]`, `[x]`, brackets) so every state remains unmistakably clear without color.

## WCAG 2.2 Legibility in Dark and Light Terminals

- Never rely solely on color to communicate state, selection, or errors: pair color with explicit text badges (`[OK]`, `[FAIL]`, `[!]`) and focus markers (`>` / active tab brackets).
- Avoid hardcoding opaque dark backgrounds across the entire terminal grid when the user's terminal theme may be light; prefer transparent panel backgrounds with high-contrast accent borders and text tones that remain legible on both dark and light emulators, or adapt cleanly using terminal-safe semantic colors.
- Ensure active focus (selected tab, highlighted action row, active confirmation button) always has a clear structural indicator (`>` prefix + bold/border accent) visible immediately at a glance.
