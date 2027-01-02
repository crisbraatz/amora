---
title: AI Adapters & Model Freedom
description: All 9 Tier-1 AI assistants, global entrypoint formats, dual-signal detection, SHA-256 reconciliation, and complete model selection freedom.
version: v1.0
locale: en-us
docSlug: adapters-and-models
chapter: 7
order: 7
---

> **Where we are in the story**: Amora works seamlessly across every major AI coding assistant without locking you into one vendor, one editor, or one model. This chapter details how all 9 Tier-1 adapters are detected, linked, repaired, and verified.

## 1. Supported AI Assistants (9 Tier-1 Providers)

Amora registers **exclusively** the **8 canonical `/amora*` command entrypoints** in every detected AI assistant and tracks each managed file's SHA-256 digest in `~/.amora/adapters.json`:

| Adapter ID | AI Assistant | Entrypoint Format | Global Target Path |
| :--- | :--- | :--- | :--- |
| `claude` | **Claude Code** | `command_md` | `~/.claude/commands/<cmd>.md` |
| `codex` | **OpenAI Codex** | `command_md` | `~/.codex/prompts/<cmd>.md` |
| `antigravity` | **Google Antigravity** | `skill_entrypoint_md` | `~/.gemini/config/skills/<cmd>/SKILL.md` |
| `cursor` | **Cursor** | `command_md` | `~/.cursor/commands/<cmd>.md` |
| `windsurf` | **Windsurf** | `command_md` | `~/.codeium/windsurf/global_workflows/<cmd>.md` |
| `opencode` | **OpenCode** | `command_md` | `$XDG_CONFIG_HOME/opencode/commands/<cmd>.md` |
| `copilot` | **GitHub Copilot** | `skill_entrypoint_md` | `~/.copilot/skills/<cmd>/SKILL.md` |
| `roo` | **Roo Code** | `command_md` | `~/.roo/commands/<cmd>.md` |
| `cline` | **Cline** | `command_md` | `~/.cline/workflows/<cmd>.md` |

## 2. Dual-Signal Detection & Automatic SHA-256 Reconciliation

Every `/amora*` invocation (`amora-core preflight`) and every run of the `amora` TUI reconciles adapters deterministically:

1. **Dual-Signal Presence Detection**: Detects installed assistants via executable binaries (`PATH` / `~/.local/bin`), desktop app bundles, IDE extensions, or existing non-Amora config files — avoiding false positives from empty folders.
2. **Automatic Linking of Newly Installed AIs**: Installing a new assistant months later connects it automatically on the next run.
3. **SHA-256 Integrity & Upgrade Repair**: Restores corrupted, deleted, or outdated managed command files atomically and cleans up obsolete files from older Amora versions.
4. **Clean Uninstallation Handling**: Removes only Amora-managed entrypoints when a previously detected assistant is uninstalled, never touching user settings or custom commands.

## 3. Complete Model Selection Freedom

Amora intentionally omits AI model configuration from `~/.amora/settings.json`:

- Pick whichever model matches your budget, latency, or reasoning needs directly inside your AI client.
- Amora's protocols, deterministic core, and command templates contain **zero hardcoded model names or version numbers** — so new model releases work on day one with zero configuration changes.

## 4. Multi-Provider Live AI Testing

Contributors developing Amora itself can run `npm run test:commands:ai` to execute an automated behavioral suite across all 8 canonical commands in isolated sandboxes, including automatic low-cost provider discovery, rate-limit failover, and end-to-end two-provider cross-AI session resume (`claim-once`).
