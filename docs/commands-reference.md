# Chapter 6 — Commands, TUI, Engine CLI & Configuration Reference

> **Where we are in the story**: This chapter is the exact technical reference for every surface Amora exposes — the 8 `/amora*` commands inside AI assistants, the flagless `amora` interactive terminal app, the internal JSON-first `amora-core` engine CLI, and the global `settings.json` schema.

---

## 1. The 8 Canonical `/amora*` Commands

Every command enforces a **strict single scope** with **zero auto-dispatch** (the sole authorized execution bridge from another command is choosing **Execute** on an existing backlog item inside `/amora-backlog`). If a user asks for an action belonging to another command, Amora refuses cleanly and tells them the exact `/amora*` command to invoke.

| Command | Scope & Lifecycle Summary |
| :--- | :--- |
| **`/amora`** | Strictly read-only dashboard. Inside a project: concise project summary, pending backlog counts (`feature`, `task`, `fix` highlighting `high` criticality), active sessions (zero raw `sess-...` IDs), and on-demand stack + versions view. Outside a project: top 5 recently touched projects across the machine (never exposing project internals until selected). Never mentions internal skills or CLI update notices. |
| **`/amora-config`** | Explicitly global preference editor across all projects and AI assistants. Displays the unified 6-preference table (profile, conversation language, explanation style, question style, autonomy, and 4 Git finish combinations) and supports atomic updates or `settings reset`. |
| **`/amora-project`** | Initializes a greenfield project (`new`) or adopts an existing repository read-only (`onboard`). Uses deterministic `amora-core project inspect` (guarding `~` / `~/.amora` via `home_directory`), supports redirecting to another folder, offers optional AS IS `brand-identity` before scaffolding/finalizing, runs automatic `git init`, supports optional per-project GitHub/GitLab remote setup, provisions local SDKs, and applies `strict_zero` (`new`) or `no_new_warnings` + legacy preservation (`onboard`). |
| **`/amora-backlog`** | Lightweight manager for planned `feature`, `task`, and `fix` items (`high`/`medium`/`low` criticality exclusively on `fix`). Lists top 5 recently modified items globally or per-project; supports add, edit, remove, and the sole authorized **Execute** bridge to launch 3-act delivery directly from an existing item. |
| **`/amora-work`** | Direct 3-act delivery engine for building, changing, or removing a `feature`, executing a technical `task`, or diagnosing and fixing a `fix`. Never creates backlog items and never performs unrelated dependency bumps; highlights pending backlog features when applicable, supports on-demand Level 2 curation, silent obsolete Level 2 removal, independent security/test verification, proactive `UI_REVIEW` (with zero commits until user approval), and automatic removal of any completed matching backlog item. |
| **`/amora-session`** | Unified session continuity manager. Lists top 5 active sessions globally or per-project with zero raw session IDs and strictly two actions: **Resume** (`claim-once` across any AI assistant, requiring confirmation on active lock conflicts) or **Delete** (cleanly destroys session + worktree). |
| **`/amora-update`** | Displays project stack and current versions, applies latest stable LTS/STS updates (auto-provisioning matching local SDKs and running pre/post OSV-Scanner CVE checks), records freshness (`project record-update`), and always runs technical reference refresh afterward (quiet unless coverage drops and requires approving new sources). |
| **`/amora-audit`** | Read-only security, architecture, and code quality audit. When called outside a repo, lists recent projects first; once a project is chosen, offers an optional Step 0 obsolescence pre-check if `last_dependency_update_at` is > 7 days old (or never run), executes full read-only security + quality checks, and returns prioritized `fix` (with criticality) and `task` (no criticality) findings — never `feature` — saving only user-approved items to `.amora/backlog/`. |

---

## 2. Public Flagless Interactive TUI (`amora`)

Run **`amora`** with **no flags or arguments** inside an interactive terminal:

- **Full-screen alternate buffer** (`\x1b[?1049h` / `\x1b[?1049l`) with clean terminal restoration on `q`, `Esc`, `Ctrl+C`, `SIGINT`, or `SIGTERM`.
- **Automatic locale detection**: `settings.profile.language` → OS locale (`detected_os_locale`) → `en-US` across `en-US`, `pt-BR`, and `es`.
- **Accessibility**: Full `NO_COLOR` compliance; zero scrollback residue; aligned `[OK]` / `[FAIL]` (`[FALHA]` / `[FALLO]`) badges across both Dependencies and Connected AI Assistants.
- **Strict flagless contract**: Passing any argument/flag exits `1` with a localized one-line reminder; running outside a TTY exits `0` with a localized one-line notice.

| Tab | What It Shows & Does |
| :--- | :--- |
| **`1 Overview`** | Mandatory dependencies (`[OK]`/`[FAIL]` + version), connected AI assistants (`[OK]` + display name for all `8 /amora*` commands), active project & open session counts, and an update banner when a newer stable release is available |
| **`2 Doctor`** | Full localized runtime & launcher diagnostics, SkillSpector auto-repair, AI adapter reconciliation diff, repo/session/orphan-worktree counters, version check status, and `Enter` to re-run diagnostics & repairs |
| **`3 Update`** | Installed vs. latest stable release, open-session safety guard (blocks automatically while any session is open), atomic SHA-256-verified self-update with rollback, and manual upgrade guidance for outdated shared OS runtimes |
| **`4 Uninstall`** | Explicit scope disclosure (`~/.amora/`, Amora-managed AI links, PATH block removed; `<repo>/.amora/` NEVER touched) and safe `Cancel`-default confirmation (`←` / `→` + `Enter`) |

**Keyboard shortcuts**: `Tab` / `Shift+Tab` / `←` `→` / `1`–`4` switch tabs · `Enter` confirm action · `Esc` return to Overview (or quit from Overview) · `q` / `Ctrl+C` quit.

---

## 3. Internal Deterministic Engine CLI (`amora-core`)

Invoked programmatically by `/amora*` commands and scripts (`shell: false`). Always returns deterministic JSON (`{ "ok": true, "data": ... }` or `{ "ok": false, "error": "..." }`):

| Command Group | Actions |
| :--- | :--- |
| **`preflight`** | `amora-core preflight` *(CLI integrity, `detected_os_locale`, adapter reconciliation, cached 1x/day update check, open session count)* |
| **`env-check`** | `amora-core env-check` *(Git, Node LTS, Python + FTS5, `uv`, pinned SkillSpector)* |
| **`update-check`** | `amora-core update-check [--force]` |
| **`adapters`** | `amora-core adapters <detect\|reconcile\|list\|unlink>` |
| **`settings`** | `amora-core settings <get\|set --json '<patch>'\|reset [--keep-onboarding]>` |
| **`project`** | `amora-core project <inspect\|register\|list\|recent\|status\|record-update\|remove-l2\|reconcile\|validate-purity>` |
| **`context`** | `amora-core context resolve --repo <path> [--project-id <id>] [--query <q>] [--surfaces <a,b>] [--include-brand-identity]` |
| **`l3-index`** | `amora-core l3-index <status\|rebuild\|ensure\|search>` |
| **`backlog`** | `amora-core backlog <list\|recent\|counts\|create\|update\|delete> [--repo <path>] [--kind <feature\|task\|fix>]` |
| **`session`** | `amora-core session <create\|list\|get\|claim\|release\|transition\|plan\|plan-get\|handoff\|ready-tasks\|task-update\|briefing\|checkpoint\|destroy\|reconcile>` |
| **`worktree`** | `amora-core worktree <create\|list\|sync\|finish\|remove>` |
| **`catalog`** | `amora-core catalog <list\|get\|put\|mirror\|prune>` |
| **`skill-architect`** | `amora-core skill-architect <self-check\|ensure-deps\|scan\|fetch\|scaffold\|snapshot\|bundle\|diff\|remove-source\|validate\|finalize-l2>` |
| **`security`** | `amora-core security <detect\|ensure\|run> --repo <path> [--mode <diff\|full>] [--base <ref>] [--scanners <csv>] [--ensure]` |
| **`test-tiers`** | `amora-core test-tiers <plan\|validate> --repo <path> [--tier <fast\|affected\|full>]` |

---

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

### Non-Configurable Invariants (Enforced by Design)
- **Level 2 catalog TTL**: Fixed 30 days.
- **Zero exposed internal skills**: Only the 8 `/amora*` commands are ever linked into AI assistants.
- **Warning & stability gates**: `strict_zero` on greenfield (`no_new_warnings` on brownfield); stable LTS/STS releases only (with legacy preservation on brownfield `onboard`).
- **Ephemeral session cleanup**: Immediate deletion of session folders and Git worktrees on completion or cancellation.

---

**Previous: [← Chapter 5 — Security & Engineering Invariants](security-and-invariants.md) · Next: [Chapter 7 — AI Adapters & Model Freedom →](adapters-and-models.md)**
