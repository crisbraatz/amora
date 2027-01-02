# Human-First TUI Ergonomics & Safe Destructive Confirmations

## Restraint & Discoverability Without Clutter

- Keep the navigation bar shallow (at most 4 focused tabs) and surface the complete keyboard legend permanently in a single-line footer (`Tab / Arrows` · `Enter` · `q`) instead of hiding basic navigation behind an extra Help modal.
- Write every label and status message in plain, human-first language localized automatically to the user's configured preference or OS locale (`en-US` fallback), free of internal file-schema jargon.

## Safe Destructive Actions

- For irreversible or high-impact operations such as global uninstall:
  1. Explicitly state **what will be removed** and **what will NEVER be touched** (user project repositories remain intact).
  2. Default focus strictly to **`Cancel`** (safe default) — never pre-select `Confirm`.
  3. Require deliberate horizontal navigation (`Right Arrow` / `Tab`) + `Enter` to confirm execution.
- For long-running operations (Doctor auto-repair, Update download/SHA-256 verification), display an inline progress indicator and disable duplicate `Enter` triggers until the operation settles.
