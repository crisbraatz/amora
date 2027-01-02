---
title: Getting Started & Installation
description: Host prerequisites, shared OS runtime policy, macOS/Linux and Windows installers, 3-step onboarding, and the flagless amora TUI.
version: v1.0
locale: en-us
docSlug: getting-started
chapter: 1
order: 1
---

> **Where we are in the story**: Before running your first `/amora*` command, Amora establishes a verified local runtime, links your installed AI assistants automatically, and learns your global language and communication profile once.

## 1. Mandatory Runtime Prerequisites

Amora is completely agnostic to the languages and frameworks you build with (TypeScript, .NET, Python, Go, Rust, Swift, Kotlin, Flutter, Java, and more). To keep its own footprint minimal and universal across macOS, Linux, and Windows, Amora depends only on five core host primitives:

| Dependency | Requirement | Why Amora Needs It |
| :--- | :--- | :--- |
| **Git** | `>= 2.25.0` (stable) | Repository inspection, branch management, and isolated `git worktree` sandboxes |
| **Node.js** | Active LTS `>= 26.0.0` (stable) | Powers the bundled `amora` TUI and deterministic `amora-core` engine (zero runtime `node_modules/` in release archives) |
| **Python 3** | `>= 3.9.0` (stable, with `sqlite3` FTS5) | Runs the embedded `skill-architect` curation engine and disposable local Level 3 FTS5 search index |
| **`uv`** | Latest stable | Provisions and isolates pinned NVIDIA SkillSpector without polluting system Python |
| **NVIDIA SkillSpector** | Pinned `v2.14.0` (`--no-llm`) | Zero-execution static security scanning of every external skill and documentation source before curation (installed automatically by Amora via `uv`) |

### Shared OS Runtime Policy

Amora draws a strict safety boundary between **Amora-owned tools** and **shared OS runtimes**:

- **Shared runtimes (`git`, `node`, `python`)**: Amora **never** silently upgrades a pre-existing shared OS runtime during installation or self-update, because other repositories on your machine may depend on it. If a runtime is missing, outdated, or a pre-release channel, the installer and the `amora` TUI (**Doctor** tab) stop with exact upgrade guidance.
- **Amora-owned tools (`uv`-managed pinned `skillspector`, `~/.amora/tools/` security scanners)**: Installed and repaired automatically inside isolated paths without affecting system packages.
- **Project SDKs during `/amora-project` and `/amora-update`**: When you explicitly create a project or approve a stack upgrade, Amora provisions the matching local SDK automatically so local builds and tests work with zero friction.

## 2. One-Command Installation

### macOS & Linux (`installers/install.sh`)

```sh
curl -fsSL https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.sh | sh
```

How `install.sh` protects your machine:

1. Written in strict POSIX `sh` (`set -eu`, zero Bashisms, verified on every CI run with `shellcheck -s sh`).
2. Checks mandatory prerequisites and installs `uv` + pinned NVIDIA SkillSpector `v2.14.0` if missing.
3. Downloads `release-manifest.json` and `amora-v<version>-posix.tar.gz`, verifies the archive **SHA-256 digest** before extracting a single file, and rejects any pre-release version.
4. Installs cleanly into `~/.amora/` (or `$AMORA_HOME`), generates POSIX launchers (`~/.amora/bin/amora`, `~/.amora/bin/amora-core`), idempotently updates your active shell profile and `~/.local/bin` symlinks, and silently links all detected AI assistants.

### Windows (`installers/install.ps1`)

```powershell
irm https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.ps1 | iex
```

How `install.ps1` handles Windows cleanly:

1. Compatible with **Windows PowerShell 5.1+** (enforcing TLS 1.2) and **PowerShell 7+**, writing BOM-less UTF-8 `manifest.json`.
2. Automatically skips Microsoft Store `WindowsApps\python*.exe` alias stubs when probing Python 3.
3. Verifies `amora-v<version>-windows.zip` via `Get-FileHash -Algorithm SHA256`, generates `%USERPROFILE%\.amora\bin\amora.cmd` and `amora-core.cmd`, updates User `PATH` idempotently, and links all detected AI assistants.

### Environment Variables & Overrides

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `AMORA_HOME` | `~/.amora` (`%USERPROFILE%\.amora`) | Custom global installation directory |
| `AMORA_RELEASE_BASE_URL` | GitHub latest release URL | Custom internal mirror or local HTTP server for manifests and archives |
| `AMORA_DISABLE_UPDATE_CHECK` | unset (`0`) | Set to `1` to disable daily remote update checks in offline or air-gapped CI |
| `AMORA_NO_MODIFY_PATH` | `0` | Set to `1` during install to skip modifying shell profiles or User `PATH` |
| `NO_COLOR` | unset | Set to any non-empty value to disable ANSI colors in the `amora` TUI |

## 3. First-Run Three-Step Adaptive Onboarding

You do not need to edit JSON files before using Amora. The very first time you invoke any `/amora*` command inside an AI assistant, Amora runs a short **3-step global setup**:

1. **Deterministic language detection**: Starts in the language of any prose sent alongside your command, falling back automatically to your OS locale and finally `en-US`.
2. **Step 1 — Conversation language**: Confirms or switches your conversation language and persists it immediately so Steps 2 and 3 render in your chosen language.
3. **Step 2 — Experience profile**: Choose between **`Non-developer`** (plain everyday language) or **`Developer`** (concise technical language).
4. **Step 3 — Working preferences**: Accept all recommended defaults in one reply or customize explanation style, question cadence, autonomy, and Git finish policy.

These global preferences apply automatically across all projects and all 9 AI assistants, and can be changed anytime via `/amora-config`.

## 4. The Interactive Terminal App (`amora`)

Whenever you want to verify dependencies, repair assistant connections, update Amora, or cleanly uninstall it, open any terminal and type:

```sh
amora
```

`amora` is a **100% flagless full-screen interactive Terminal UI** (alternate screen buffer, zero scrollback clutter, automatic localization across `en-US`, `pt-BR`, and `es`, and full `NO_COLOR` support):

- **Tab `1 Overview`**: Displays installed version, the 5 mandatory dependencies with `[OK]`/`[FAIL]` indicators, all connected AI assistants, active project and open session counts, and an update notice banner when a newer stable release is available.
- **Tab `2 Doctor`**: Runs full deterministic environment diagnostics, auto-repairs Amora-owned pinned SkillSpector via `uv`, reconciles AI adapter links, restores missing CLI launchers, prunes expired Level 2 catalog entries and orphan worktrees, refreshes local FTS5 indexes, and checks for updates.
- **Tab `3 Update`**: Downloads and SHA-256-verifies the latest stable release archive, swaps the runtime atomically with automatic rollback on error, and **blocks automatically while any open session exists**.
- **Tab `4 Uninstall`**: Enforces a safe 2-step confirmation (`Cancel` selected by default), removes exclusively `~/.amora/`, Amora-managed `/amora*` links, and Amora's `PATH` block — and **never touches any project repository**.
