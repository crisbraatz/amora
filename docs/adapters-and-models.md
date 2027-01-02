# Chapter 7 — AI Adapters & Model Freedom

> **Where we are in the story**: Amora is engineered to work seamlessly across every major AI coding assistant without locking you into one vendor, one IDE, or one model. This chapter details how all 9 Tier-1 adapters are detected, linked, repaired, and tested.

---

## 1. Supported AI Assistants (9 Tier-1 Providers)

Amora registers **exclusively** the **8 canonical `/amora*` command entrypoints** in every detected AI assistant and tracks each managed file's SHA-256 digest in `~/.amora/adapters.json`:

| Adapter ID | AI Assistant | Entrypoint Format | Global Target Path |
| :--- | :--- | :--- | :--- |
| `claude` | **Claude Code** | `command_md` | `~/.claude/commands/<cmd>.md` |
| `codex` | **OpenAI Codex** | `skill_entrypoint_md` | `~/.codex/skills/<cmd>/SKILL.md` |
| `antigravity` | **Google Antigravity** | `skill_entrypoint_md` | `~/.gemini/config/skills/<cmd>/SKILL.md` |
| `cursor` | **Cursor** | `command_md` | `~/.cursor/commands/<cmd>.md` |
| `windsurf` | **Windsurf** | `command_md` | `~/.codeium/windsurf/global_workflows/<cmd>.md` |
| `opencode` | **OpenCode** | `command_md` | `$XDG_CONFIG_HOME/opencode/commands/<cmd>.md` *(default `~/.config/opencode/commands/`)* |
| `copilot` | **GitHub Copilot** | `skill_entrypoint_md` | `~/.copilot/skills/<cmd>/SKILL.md` |
| `roo` | **Roo Code** | `command_md` | `~/.roo/commands/<cmd>.md` |
| `cline` | **Cline** | `command_md` | `~/.cline/workflows/<cmd>.md` |

- Assistants using the Agent Skills entrypoint format (`codex`, `antigravity`, `copilot`) receive valid YAML frontmatter (`name` + concise jargon-free `description`) strictly for the 8 `/amora*` command entrypoints — **never** for Level 1, Level 2, Level 3, `brand-identity`, or `skill-architect`.

---

## 2. Dual-Signal Detection & Automatic SHA-256 Reconciliation

Every `/amora*` invocation (`amora-core preflight`) and every run of the `amora` TUI (**Overview** / **Doctor**) reconciles adapters deterministically:

1. **Dual-Signal Presence Detection**: Detects installed assistants via executable binaries (`PATH` / `~/.local/bin`), desktop app bundles, IDE extension folders, or existing non-Amora configuration files inside the assistant's home folder — avoiding false positives from empty directories.
2. **Automatic Linking of Newly Installed AIs**: Install Cursor, Codex, or Antigravity months after installing Amora and it is detected and linked automatically on the next run.
3. **SHA-256 Integrity & Upgrade Repair**: Compares every managed file on disk against `~/.amora/adapters.json` and the current Amora release. Corrupted, manually deleted, or outdated command files are restored atomically, and obsolete command files from previous Amora releases are removed cleanly.
4. **Clean Uninstallation Handling**: When an assistant previously detected via binary/app/extension is uninstalled from the machine, Amora removes only its managed command entrypoints and cleans up `adapters.json`.
5. **Strict Ownership Boundary**: Amora **never** modifies or deletes user settings, custom user slash commands, or user-installed skills.

---

## 3. Complete Model Selection Freedom

Amora intentionally removes all AI model configuration from `~/.amora/settings.json`:

- Choose whichever model fits your budget, speed, or reasoning depth directly inside your AI client (Claude Code, Codex, Antigravity, Cursor, Copilot, Orca, etc.).
- Amora's protocols, deterministic core, and command templates contain **zero hardcoded model names or version numbers** — so new models work automatically on day one with zero configuration updates.

---

## 4. Multi-Provider Live AI Testing (`npm run test:commands:ai`)

For contributors developing Amora itself, `scripts/test-commands-ai.mjs` runs an automated behavioral suite across all 8 canonical `/amora*` commands against isolated, uncommitted sandbox projects:

- **Automatic Low-Cost Provider Discovery & Failover**: Detects installed authenticated CLIs (`claude` `haiku`, `codex` cheapest `terra`/`luna`/`mini`, `agy` cheapest `hydrogen`/`helium` low), ranks available quota, and fails over automatically on rate limits.
- **Scenario 17 — Live Cross-AI Session Resume**: Whenever `>= 2` real AI CLIs are authenticated on the machine, automatically runs an end-to-end two-provider handoff test (starting a session on Provider A, switching to Provider B, verifying the active `claim-once` lock warning, and confirming clean takeover via `/amora-session`).

---

**Previous: [← Chapter 6 — Commands, TUI, Engine CLI & Configuration Reference](commands-reference.md) · Next: [Chapter 8 — Architecture Decision Records (ADRs) →](architecture/)**
