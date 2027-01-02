---
title: Adaptive Experience, Brand Craft & Project Lifecycle
description: Dual communication profiles, greenfield new vs. brownfield onboard inspection, built-in brand identity, Anti-AI-Slop visual craft, and the 3-kind backlog.
version: v1.0
locale: en-us
docSlug: audience-and-experience
chapter: 2
order: 2
---

> **Where we are in the story**: With Amora installed and your preferences saved, this chapter explains how Amora adapts its communication to who you are, handles greenfield and brownfield repositories safely, applies optional brand identity and visual craft, and organizes upcoming work in a lightweight 3-kind backlog.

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
- **Explanation style**: `concise` (minimal output), `balanced` (decision + brief rationale), or `teaching` (step-by-step concepts and trade-offs).
- **Question style**: `grouped` (concise batch in one turn) or `one_by_one` (single focused question at a time).
- **Autonomy & Git finish policy**: `guided` / `balanced` / `autonomous` paired with all 4 combinations of separate/current branch × automatic push on/off.

## 2. Greenfield (`new`) vs. Brownfield (`onboard`) Project Lifecycle

Running `/amora-project` starts with a deterministic filesystem inspection via `amora-core project inspect --repo "<target-path>"`:

| Classification | Condition | Recommended Action |
| :--- | :--- | :--- |
| `already_initialized` | Valid `<repo>/.amora/project.json` exists outside global `~/.amora` | Directs user to `/amora` or allows picking another folder |
| `home_directory` | Target is the user's home directory (`~`) or a filesystem root | Prompts user to choose or create a dedicated project subfolder |
| `empty_or_nonexistent` | Folder does not exist yet or is completely empty | Recommends **New Project (`new`)** |
| `greenfield_neutral_only` | Contains **only** neutral files (`.git`, `README*`, `LICENSE*`, `.gitignore`, `assets/brand/*`, etc.) | Recommends **New Project (`new`)** while preserving neutral files and detecting brand assets |
| `brownfield_code` | Contains source code, package manifests, `.github/`, or any non-neutral file | Recommends **Adopt Existing Project (`onboard`)** |

### Path A — Starting a New Project (`new`)

1. **Product & Scale Discovery**: Aligns business purpose, target surfaces, expected scale, and proportional architecture.
2. **Optional Built-In Brand Identity**: Before scaffolding, offers to skip branding, reuse existing brand assets, or build a complete brand identity (naming, palette, typography, logo, mascots, tokens).
3. **Stack Proposal & Official Reference Approval**: Proposes latest stable LTS/STS technologies and requests explicit approval of official technical guides before curating them.
4. **Pure, Verified Scaffold**: Generates a clean foundation with `0` warnings (`strict_zero`), initial passing tests, security verification, automatic `git init` when needed, and optional GitHub/GitLab remote linking.
5. **Optional Backlog Seeding**: Offers to save spontaneously discussed feature ideas into the project backlog.

### Path B — Adopting an Existing Repository (`onboard`)

1. **100% Read-Only Discovery (Zero Judgment)**: Scans structure, frameworks, pinned versions, tests, and security posture without editing or criticizing existing code.
2. **Legacy Pragmatism**: Preserves legacy versions until `/amora-update` is explicitly run, and applies the `no_new_warnings` ratchet when pre-existing warnings exist so future deliveries introduce strictly zero new warnings.
3. **Living Documentation**: Commits only `<repo>/.amora/` metadata, curated stack guides, and initial business domain docs, optionally recommending `/amora-audit` afterward.

## 3. Built-In Visual Craft, Accessibility & Fluid Motion

Whenever a project includes a graphical surface (`web`, `mobile-native`, `desktop`), Amora automatically activates three craft disciplines:

- **Anti-AI-Slop Visual Craft**: Rejects cliché generic gradients and low-contrast cards in favor of cohesive design tokens, editorial typography, and brand alignment.
- **WCAG 2.2 AA Accessibility & Ergonomics**: Enforces contrast ratios (`>= 4.5:1` text, `>= 3:1` UI), semantic landmarks, full keyboard navigation, visible `:focus-visible` rings, and minimum touch targets.
- **GPU-Only Fluid Motion**: Restricts animations to compositor-friendly properties (`transform`, `opacity`) and always honors `prefers-reduced-motion: reduce`.

## 4. The Lightweight 3-Kind Backlog (`/amora-backlog`)

Planned work lives as clean `en-US` Markdown files under `<repo>/.amora/backlog/` split into **3 kinds**:

| Kind | Directory | Criticality Field | Purpose |
| :--- | :--- | :--- | :--- |
| **`feature`** | `.amora/backlog/features/<id>-<slug>.md` | None | User-facing capabilities and business requirements |
| **`task`** | `.amora/backlog/tasks/<id>-<slug>.md` | None | Technical debt, refactoring, performance, CI, or architecture work |
| **`fix`** | `.amora/backlog/fixes/<id>-<slug>.md` | **`high` · `medium` · `low`** | Confirmed bugs and security vulnerabilities |

Every item receives a collision-free 4-character alphanumeric ID so parallel branches never clash. `/amora-backlog` is the **sole command authorized to launch execution (`Execute`)** from a stored backlog item, and completed items are removed automatically upon delivery.
