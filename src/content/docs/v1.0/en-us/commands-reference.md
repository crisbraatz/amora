---
title: Commands, TUI, Engine CLI & Configuration Reference
description: Complete specification of all 8 canonical /amora* commands, the flagless amora TUI tabs and shortcuts, the JSON amora-core CLI, and settings.json.
version: v1.0
locale: en-us
docSlug: commands-reference
chapter: 6
order: 6
---

> **Where we are in the story**: This chapter is the exact reference for every surface Amora exposes — the 8 `/amora*` commands inside AI assistants, the flagless `amora` terminal app, the JSON-first `amora-core` CLI, and global `settings.json`.

## 1. The 8 Canonical `/amora*` Commands

Every command owns a **strict single scope** with **zero auto-dispatch** (the sole execution bridge is selecting **Execute** on an existing item inside `/amora-backlog`):

| Command | Scope & Lifecycle Summary |
| :--- | :--- |
| **`/amora`** | Read-only dashboard: project summary, backlog counts (highlighting `high` fixes), active sessions, stack + versions, or top 5 recent projects when called outside a repo. |
| **`/amora-config`** | Global preference editor across all projects and AI assistants: profile, language, explanation style, question style, autonomy, Git finish policy, or reset. |
| **`/amora-project`** | Initializes a greenfield project (`new`) with latest LTS/STS stack and optional brand identity, or adopts an existing repo (`onboard`) 100% read-only with legacy pragmatism. |
| **`/amora-backlog`** | Manages planned `feature`, `task`, and prioritized `fix` (`high`/`medium`/`low`) items; lists top 5 recent items and launches verified delivery via **Execute**. |
| **`/amora-work`** | Direct Three-Act delivery for building, changing, or removing a `feature`, executing a `task`, or diagnosing and fixing a `fix`. Automatically removes matching completed backlog items. |
| **`/amora-session`** | Unified cross-AI session manager with two actions: **Resume** (`claim-once` across any assistant) or **Delete** (cleanly destroys session and worktree). |
| **`/amora-update`** | Reviews stack versions, applies latest stable LTS/STS updates with local SDK provisioning and pre/post OSV-Scanner checks, and refreshes official technical references. |
| **`/amora-audit`** | Read-only security, architecture, and quality audit surfacing prioritized `fix` and `task` findings (never `feature`), saving only user-approved items to the backlog. |

## 2. Public Flagless Interactive TUI (`amora`)

Run **`amora`** with no arguments inside any interactive terminal:

| Tab | What It Shows & Does |
| :--- | :--- |
| **`1 Overview`** | Mandatory dependencies (`[OK]`/`[FAIL]`), connected AI assistants, active project & open session counts, and stable update banner |
| **`2 Doctor`** | Full diagnostics, SkillSpector auto-repair, AI adapter reconciliation, launcher repair, expired catalog & orphan worktree pruning, and FTS5 refresh |
| **`3 Update`** | SHA-256-verified atomic self-update with automatic rollback; blocks safely whenever any open session exists |
| **`4 Uninstall`** | Removes exclusively `~/.amora/`, Amora-managed command links, and Amora's `PATH` block (`Cancel` default; never touches project repos) |

**Keyboard shortcuts**: `Tab` / `Shift+Tab` / `←` `→` / `1`–`4` switch tabs · `Enter` confirm · `Esc` back/quit · `q` / `Ctrl+C` quit.

## 3. Internal Deterministic Engine CLI (`amora-core`)

Always returns deterministic JSON (`{ "ok": true, "data": ... }` or `{ "ok": false, "error": "..." }`):

| Command Group | Actions |
| :--- | :--- |
| **`preflight`** | `amora-core preflight` |
| **`env-check`** | `amora-core env-check` |
| **`adapters`** | `amora-core adapters <detect\|reconcile\|list\|unlink>` |
| **`settings`** | `amora-core settings <get\|set --json '<patch>'\|reset>` |
| **`project`** | `amora-core project <inspect\|register\|list\|recent\|status\|record-update\|remove-l2\|reconcile\|validate-purity>` |
| **`context`** | `amora-core context resolve --repo <path> [--project-id <id>] [--query <q>]` |
| **`l3-index`** | `amora-core l3-index <status\|rebuild\|ensure\|search>` |
| **`backlog`** | `amora-core backlog <list\|recent\|counts\|create\|update\|delete>` |
| **`session`** | `amora-core session <create\|list\|get\|claim\|release\|transition\|plan\|handoff\|task-update\|briefing\|checkpoint\|destroy\|reconcile>` |
| **`worktree`** | `amora-core worktree <create\|list\|sync\|finish\|remove>` |
| **`catalog`** | `amora-core catalog <list\|get\|put\|mirror\|prune>` |
| **`skill-architect`** | `amora-core skill-architect <ensure-deps\|scan\|fetch\|scaffold\|snapshot\|bundle\|diff\|remove-source\|validate\|finalize-l2>` |
| **`security`** | `amora-core security <detect\|ensure\|run> --repo <path> --mode <diff\|full>` |
| **`test-tiers`** | `amora-core test-tiers <plan\|validate> --repo <path> --tier <fast\|affected\|full>` |

## 4. Global Settings Schema (`~/.amora/settings.json`)

```json
{
  "schema_version": "1.0",
  "onboarding_completed": true,
  "profile": {
    "persona": "developer",
    "language": "auto",
    "explanation_style": "balanced",
    "question_style": "grouped"
  },
  "workflow": {
    "autonomy_level": "balanced",
    "git_finish_policy": {
      "branch_strategy": "feature_branch",
      "push_on_finish": false
    }
  }
}
```
