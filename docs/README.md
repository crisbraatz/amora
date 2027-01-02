# Amora Technical Documentation

Welcome to the official technical documentation for **Amora** (*A developer's best friend.*).

This documentation is written in a logical, end-to-end engineering narrative — serving both as the authoritative technical guide for developers evaluating or extending Amora and as the versioned source of truth ingested by the official Amora website.

---

## The Engineering Problem Amora Solves

Modern AI coding assistants are strong at generating code in short bursts, yet fragile across multi-hour or multi-day software deliveries:

1. **Assistant Lock-In & Lost Context**: Hitting a quota wall or switching editors mid-feature wipes out working state, forcing teams to repeat decisions and re-audit half-written diffs.
2. **Inconsistent Quality & Unvetted Prompts**: Relying on ad-hoc prompt packs or popularity-ranked skill marketplaces introduces prompt injection risks, outdated APIs, pre-release churn, and generic "AI-slop" interfaces.
3. **Repository Pollution**: Leaving temporary plans, scratch notes, session state, or broken branches inside project repositories degrades Git hygiene and breaks multi-developer collaboration.
4. **Audience Mismatch**: Non-developers struggle with raw Git/CLI jargon, while senior engineers need concise technical plans, blast-radius analysis, verifiable test tiers, and deterministic security gates.

Amora resolves these failure modes through a clean architectural split: **a deterministic local engine owns state, isolation, and safety**, while **your chosen AI assistant owns reasoning and implementation**.

---

## Architectural Philosophy: Deterministic Core vs. AI Reasoning

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        AI Reasoning Layer (Any AI)                         │
│   Claude Code · Codex · Antigravity · Cursor · Windsurf · OpenCode         │
│   GitHub Copilot · Roo Code · Cline                                        │
│                                                                            │
│   • 8 single-scope /amora* commands (zero exposed internal skills)         │
│   • 3 concise internal orchestration protocols                             │
│   • Selectively loaded Level 1 / Level 2 / Level 3 skills                  │
└──────────────────────────────────┬─────────────────────────────────────────┘
                                   │ Strict JSON-first CLI (shell: false)
┌──────────────────────────────────▼─────────────────────────────────────────┐
│                    Deterministic Core (`amora-core`)                       │
│   TypeScript (Node.js Active LTS >= 26, zero runtime npm dependencies)     │
│   + Python 3 stdlib (`sqlite3` FTS5 + embedded `skill-architect`)          │
│                                                                            │
│   • Atomic writes & cross-platform lockdirs   • Git worktree lifecycle     │
│   • Formal session state machine & claim-once • Selective test-tier engine │
│   • Pre-persistence secret sanitization       • On-demand security runners │
│   • 9-adapter SHA-256 reconciliation          • Repository purity checks   │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Why this split matters**: LLMs should never be trusted to remember lock semantics, verify SHA-256 checksums, prune orphan Git worktrees, enforce state transitions, or redact leaked tokens by willpower alone. Amora moves every safety-critical invariant into deterministic code and lets the AI focus 100% on product design, architecture, code, and tests.

---

## Global vs. Repository Topology

Every file Amora creates belongs strictly to one of two cleanly separated boundaries:

```text
~/.amora/                                        (Global — never committed)
├── manifest.json                                Installed version & archive SHA-256
├── settings.json                                User profile, language, autonomy & Git policy
├── projects.json                                Registered repositories across the machine
├── adapters.json                                Linked AI assistants + SHA-256 file ledger
├── update-check.json                            Shared 1x/day remote release check cache
├── bin/                                         POSIX/Windows launchers (`amora`, `amora-core`)
├── runtime/                                     Bundled TUI + compiled deterministic core
├── tools/                                       On-demand SHA-256-verified security scanners
├── engine/
│   ├── skill-architect/                         Embedded private 4-Criterion curation engine
│   ├── l3-index/                                Zero-LLM Python sqlite3 FTS5 indexer
│   └── protocols/                               3 internal orchestration protocols
├── skills/level-1/                              17 built-in technology-agnostic domains
├── commands/                                    8 canonical /amora* command definitions
├── catalog/level-2/                             30-day fixed-TTL full-mirror L2 skill cache
├── cache/<project-id>/l3-index-<hash>.sqlite    Disposable per-worktree local FTS5 index
├── sessions/<project-id>/<session-id>/          Ephemeral session checkpoints (deleted on finish)
└── worktrees/<project-id>/<session-id>/         Isolated Git worktree (deleted on finish)

<repo>/.amora/                                   (Committed — concrete final artifacts only)
├── project.json                                 Surfaces, stack, warning policy, remote & update freshness
├── test-tiers.json                              Optional declarative selective test tiers (`fast`/`affected`/`full`)
├── backlog/
│   ├── features/<id>-<slug>.md                  Planned business features (no criticality)
│   ├── tasks/<id>-<slug>.md                     Technical improvements (no criticality)
│   └── fixes/<id>-<slug>.md                     Known bugs/fixes (criticality: high | medium | low)
└── skills/
    ├── level-2/<skill-name>/                    Curated official stack & readability guides
    └── level-3/business-domain/                 Living business domain (Markdown source of truth)
        ├── SKILL.md
        └── references/
            ├── features/<id>-<slug>.md          Delivered feature specifications
            └── decisions/<id>-<slug>.md         Architecture Decision Records (ADRs)
```

---

## Logical Reading Sequence (Chapters 1–8)

Read these guides in order for the complete story from installation to supply-chain verification, or jump directly to the chapter you need:

| Chapter | Guide | Covers |
| :--- | :--- | :--- |
| **Chapter 1** | [Getting Started & Installation](getting-started.md) | Host prerequisites, shared OS runtime policy, macOS/Linux & Windows installers, environment overrides, 3-step OS-locale onboarding, and the flagless `amora` TUI |
| **Chapter 2** | [Adaptive Experience, Brand Craft & Project Lifecycle](audience-and-experience.md) | Dual communication profiles (`non_developer` vs. `developer`), greenfield (`new`) vs. brownfield (`onboard`) inspection, optional built-in `brand-identity`, Anti-AI-Slop & WCAG craft, and the lightweight 3-kind backlog |
| **Chapter 3** | [Workflow, Worktrees, Selective Test Tiers & Cross-AI Sessions](workflow-and-sessions.md) | Three-Act delivery lifecycle, isolated Git worktrees, wave execution, `fast`/`affected`/`full` + Linux-first cross-OS test tiers, optional `UI_REVIEW`, formal state machine, and `claim-once` cross-AI resume |
| **Chapter 4** | [Three-Tier Private Skill Architecture](skills-architecture.md) | All 17 built-in Level 1 domains & surface activation matrix, Level 2 4-Criterion official curation (`skill-architect`) & 30-day mirror catalog, and Level 3 Markdown domain + zero-LLM SQLite3 FTS5 search |
| **Chapter 5** | [Security & Engineering Invariants](security-and-invariants.md) | Zero-warning & brownfield ratchet policies, LTS/STS enforcement, zero-execution SkillSpector scanning, subprocess/filesystem hardening, pre-persistence secret redaction, 5 on-demand security scanners, purity validation, and SLSA release provenance |
| **Chapter 6** | [Commands, TUI, Engine CLI & Configuration Reference](commands-reference.md) | Complete specification of all 8 canonical `/amora*` commands, `amora` TUI tabs & keyboard map, internal JSON `amora-core` CLI groups, and `settings.json` schema |
| **Chapter 7** | [AI Adapters & Model Freedom](adapters-and-models.md) | All 9 Tier-1 AI assistants, global entrypoint formats, dual-signal detection, automatic SHA-256 reconciliation, model selection freedom, and multi-provider AI testing |
| **Chapter 8** | [Architecture Decision Records (ADRs)](architecture/) | Immutable records capturing Amora's foundational engineering decisions |

---

**Start with [Chapter 1 — Getting Started & Installation →](getting-started.md)**
