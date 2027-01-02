# Chapter 2 — Adaptive Experience, Brand Craft & Project Lifecycle

> **Where we are in the story**: With Amora installed and your preferences saved, this chapter explains how Amora adapts its communication to who you are, handles greenfield and brownfield repositories safely, applies optional brand identity and Anti-AI-Slop visual craft, and organizes upcoming work in a lightweight 3-kind backlog.

---

## 1. Two Communication Profiles, One Uncompromising Quality Bar

Amora avoids bloated persona matrices in favor of **two distinct communication profiles** stored in `~/.amora/settings.json`:

| Preference | `non_developer` | `developer` |
| :--- | :--- | :--- |
| **Target audience** | Product builders, founders, designers, analysts, and first-time creators | Software engineers, tech leads, architects, and full-stack teams |
| **Vocabulary in chat** | Plain human consequences and product behavior; zero Git, branch, schema, or terminal jargon | Direct technical rationale, blast radius, contracts, versions, and Git branch specifics |
| **Stack & source approval** | Plain-language summary of what each official guide covers before downloading | Structured table (`Category · Area · Official source · Status`) before downloading |
| **Git finish explanations** | Describes saving changes cleanly (and optional cloud backup) without raw Git commands | Explicit branch, commit, rebase, and push/remote state |
| **Underlying engineering bar** | **100% identical** — strict LTS/STS, zero warnings, security scanners, tests, isolated worktrees | **100% identical** — strict LTS/STS, zero warnings, security scanners, tests, isolated worktrees |

### Same Engineering Decision, Two Voices

- **`non_developer`**: *"Who should be able to invite new people to this app? If any member can send invitations, people outside your team could gain access without an admin's review. I recommend restricting invites to admins and adding an automatic check to confirm that rule."*
- **`developer`**: *"Enforcing admin-only RBAC on `POST /invitations`, recording the authorization contract in the domain ADR, and adding unit + negative `403` integration tests under the `affected` tier with zero warnings."*

### Four Complementary Working Preferences

Independently of your profile, `/amora-config` lets you tune:
- **Conversation language**: `auto` (OS locale / prompt language) or any explicit language (`en-US`, `pt-BR`, `es`, etc.) — while disk artifacts remain strictly `en-US`.
- **Explanation style**: `concise` (minimal output), `balanced` (decision + brief rationale), or `teaching` (explains concepts and trade-offs step by step).
- **Question style**: `grouped` (concise batch of questions in one turn) or `one_by_one` (single focused question at a time).
- **Autonomy & Git finish policy**: `guided` / `balanced` / `autonomous` paired with all 4 Git combinations:
  - Separate branch (`feature_branch`) + local only (`push_on_finish: false`) — default
  - Separate branch (`feature_branch`) + automatic push (`push_on_finish: true`)
  - Base/current branch (`merge_to_base`) + local only (`push_on_finish: false`)
  - Base/current branch (`merge_to_base`) + automatic push (`push_on_finish: true`)

---

## 2. Greenfield (`new`) vs. Brownfield (`onboard`) Project Lifecycle

Running `/amora-project` starts with a deterministic filesystem inspection via `amora-core project inspect --repo "<target-path>"` (never guessing via LLM heuristics):

| Classification | Condition | Recommended Action |
| :--- | :--- | :--- |
| `already_initialized` | Valid `<repo>/.amora/project.json` exists outside global `AMORA_HOME` (`~/.amora`) | Directs user to `/amora` or allows picking another folder |
| `home_directory` | Target is the user's home directory (`~`) or a filesystem root | Prompts user to choose or create a dedicated project subfolder (`choose_subdir`) |
| `empty_or_nonexistent` | Folder does not exist yet or is completely empty | Recommends **New Project (`new`)** |
| `greenfield_neutral_only` | Contains **only** files from the closed neutral allowlist (`.git`, `README*`, `LICENSE*`, `.gitignore`, `.gitattributes`, `.editorconfig`, `assets/brand/*`, logos/media) | Recommends **New Project (`new`)** while preserving neutral files and detecting existing brand assets |
| `brownfield_code` | Contains source code, package manifests, `.github/`, `.vscode/`, or any non-neutral file | Recommends **Adopt Existing Project (`onboard`)** |

Users never have to `cd` out of their current workspace first — `/amora-project` accepts an explicit target path and redirects cleanly.

### Path A — Starting a New Project (`new`)

1. **Product & Scale Discovery**: Aligns business purpose, target surfaces (`web`, `mobile-native`, `desktop`, `cli`, `script`, `api`, `library`), expected scale, and proportional architecture (from a single script to multi-module clean architecture or API + worker topology).
2. **Optional Built-In Brand Identity (`Stage A1.5`)**: Before scaffolding (so project names, solution files, package names, and design tokens align from day one), offers to skip branding, reuse existing brand assets, or invoke Amora's built-in **`brand-identity`** discipline AS IS to create or complement naming, palette, typography, logo, and tokens.
3. **Stack Proposal & Official Reference Approval**: Proposes latest stable LTS/STS technologies and requests explicit approval of official stack/style guides before curating Level 2 skills (automatically provisioning matching local SDKs/runtimes so local builds work immediately).
4. **Pure, Verified Scaffold**: Generates a clean, minimal foundation — **never** jumping ahead to build unrequested product features — with `0` warnings (`warning_policy: "strict_zero"`), initial passing tests, diff-scoped security verification, automatic `git init` when `.git` is absent, and optional per-project GitHub or GitLab remote linking.
5. **Optional Backlog Seeding**: Offers to save discussed initial feature ideas into `.amora/backlog/features/` for future `/amora-work` or `/amora-backlog` runs.

### Path B — Adopting an Existing Repository (`onboard`)

1. **100% Read-Only Discovery (Zero Judgment)**: Scans existing structure, frameworks, pinned versions, tests, and security posture **without editing or judging existing code**.
2. **Legacy Pragmatism**:
   - **Legacy version preservation**: Onboarded repositories may run older critical runtimes or libraries; Amora installs matching local SDKs if needed and curates Level 2 guides for the repository's actual versions until the team explicitly chooses to upgrade via `/amora-update`.
   - **Zero-new-warnings ratchet (`no_new_warnings`)**: Existing repositories with legacy warnings are never forced to fix thousands of unrelated warnings during feature work; Amora records `warning_policy: "no_new_warnings"` so future deliveries introduce strictly zero new warnings on touched files.
3. **Optional Brand Identity (`Stage B2.5`)**: Detects existing brand assets or optionally establishes/complements brand tokens.
4. **Living Documentation & Safe Recommendation**: Commits only `<repo>/.amora/` (metadata, curated Level 2 guides, initial Level 3 business domain map), ensures `.git` exists (with optional GitHub/GitLab remote setup), and optionally recommends running `/amora-audit` later if the team wants a read-only improvement roadmap.

---

## 3. Built-In Visual Craft, Accessibility & Fluid Motion

Whenever a project includes a graphical surface (`web`, `mobile-native`, `desktop`), Amora automatically loads three dedicated Level 1 disciplines — ensuring every screen feels intentional rather than generic:

- **Anti-AI-Slop Visual Craft (`ui-craft-anti-slop`)**: Rejects cliché SaaS gradients, overcrowded dashboards, low-contrast grey-on-grey cards, and arbitrary spacing in favor of cohesive design tokens, intentional typography hierarchy, clear visual rhythm, and brand alignment.
- **WCAG 2.2 AA Accessibility & Ergonomics (`ux-accessibility-ergonomics`)**: Enforces contrast ratios (`>= 4.5:1` text, `>= 3:1` UI components), semantic landmarks, full keyboard navigation, visible `:focus-visible` rings, minimum touch targets (`>= 44×44px`), and ergonomic CLI/TUI output (`NO_COLOR`, clear exit codes) on non-graphical surfaces.
- **GPU-Only Fluid Motion (`motion-interaction-design`)**: Limits animations strictly to compositor-friendly properties (`transform`, `opacity`), enforces crisp interaction durations, and always honors `prefers-reduced-motion: reduce`.

---

## 4. The Lightweight 3-Kind Backlog (`/amora-backlog`)

Instead of recreating a heavy issue tracker, Amora stores planned work as clean `en-US` Markdown files under `<repo>/.amora/backlog/` split into exactly **3 kinds**:

| Kind | Directory | Criticality Field | Purpose |
| :--- | :--- | :--- | :--- |
| **`feature`** | `.amora/backlog/features/<id>-<slug>.md` | None | User-facing capabilities and business requirements |
| **`task`** | `.amora/backlog/tasks/<id>-<slug>.md` | None | Technical debt, refactoring, performance, CI, or architecture improvements |
| **`fix`** | `.amora/backlog/fixes/<id>-<slug>.md` | **`high` · `medium` · `low`** | Confirmed bugs and security vulnerabilities (surfaced prominently in `/amora` when `high`) |

- **Collision-free IDs**: Every item receives a non-sequential 4-character lowercase alphanumeric ID (e.g., `k7m2-checkout.md`) so parallel branches and concurrent sessions never clash on ticket numbers.
- **Clean Separation from `/amora-work`**:
  - `/amora-backlog` manages planned items (list top 5 recently modified globally or locally, add, edit, remove) and is the **sole command authorized to launch execution (`Execute`)** from a stored backlog item.
  - `/amora-work` executes immediate deliveries directly without creating backlog items, and automatically removes any matching backlog item upon successful completion.

---

**Next: [Chapter 3 — Workflow, Worktrees, Selective Test Tiers & Cross-AI Sessions →](workflow-and-sessions.md)**
