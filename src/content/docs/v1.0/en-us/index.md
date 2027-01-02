---
title: Documentation Overview
description: System philosophy, deterministic core vs. AI reasoning, and global vs. repository topology for Amora.
version: v1.0
locale: en-us
docSlug: index
order: 0
---

Welcome to the official technical documentation for **Amora** (*A developer's best friend.*).

This guide is organized as a logical, end-to-end engineering narrative covering everything from first install to supply-chain verification.

## The Engineering Problem Amora Solves

Modern AI coding assistants are strong at generating code in short bursts, yet fragile across multi-hour or multi-day software deliveries:

1. **Assistant Lock-In & Lost Context**: Hitting a quota wall or switching editors mid-feature wipes out working state, forcing teams to repeat decisions and re-audit half-written diffs.
2. **Inconsistent Quality & Unvetted Prompts**: Relying on ad-hoc prompt packs or popularity-ranked skill marketplaces introduces prompt injection risks, outdated APIs, pre-release churn, and generic "AI-slop" interfaces.
3. **Repository Pollution**: Leaving temporary plans, scratch notes, session state, or broken branches inside project repositories degrades Git hygiene and breaks multi-developer collaboration.
4. **Audience Mismatch**: Non-developers struggle with raw Git and CLI jargon, while senior engineers need concise technical plans, blast-radius analysis, verifiable test tiers, and deterministic security gates.

Amora resolves these failure modes through a clean architectural split: **a deterministic local engine owns state, isolation, and safety**, while **your chosen AI assistant owns reasoning and implementation**.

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

LLMs should never be trusted to remember lock semantics, verify SHA-256 checksums, prune orphan Git worktrees, enforce state transitions, or redact leaked tokens by willpower alone. Amora moves every safety-critical invariant into deterministic code and lets the AI focus 100% on product design, architecture, code, and tests.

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
├── engine/                                      Embedded curation engine, FTS5 indexer & protocols
├── skills/level-1/                              17 built-in technology-agnostic domains
├── commands/                                    8 canonical /amora* command definitions
├── catalog/level-2/                             30-day fixed-TTL full-mirror L2 skill cache
├── cache/<project-id>/l3-index-<hash>.sqlite    Disposable per-worktree local FTS5 index
├── sessions/<project-id>/<session-id>/          Ephemeral session checkpoints (deleted on finish)
└── worktrees/<project-id>/<session-id>/         Isolated Git worktree (deleted on finish)

<repo>/.amora/                                   (Committed — concrete final artifacts only)
├── project.json                                 Surfaces, stack, warning policy, remote & update freshness
├── test-tiers.json                              Optional declarative selective test tiers (`fast`/`affected`/`full`)
├── backlog/                                     Planned features, tasks, and prioritized fixes
└── skills/
    ├── level-2/<skill-name>/                    Curated official stack & readability guides
    └── level-3/business-domain/                 Living business domain (Markdown source of truth)
```

## Logical Reading Sequence (Chapters 1–8)

| Chapter | Guide | Covers |
| :--- | :--- | :--- |
| **Chapter 1** | Getting Started & Installation | Prerequisites, macOS/Linux & Windows installers, env overrides, 3-step onboarding, and the `amora` TUI |
| **Chapter 2** | Adaptive Experience & Lifecycle | Dual communication profiles, greenfield vs. brownfield inspection, brand craft, and 3-kind backlog |
| **Chapter 3** | Workflow, Worktrees & Sessions | Three-Act delivery, isolated worktrees, selective test tiers, state machine, and cross-AI resume |
| **Chapter 4** | Three-Tier Skill Architecture | All 17 Level 1 domains, 4-Criterion official curation & 30-day catalog, and Level 3 SQLite FTS5 |
| **Chapter 5** | Security & Invariants | Zero-warning & LTS/STS gates, SkillSpector scanning, 5 on-demand security scanners, and SLSA releases |
| **Chapter 6** | Commands, TUI & Config Reference | Complete specification of all 8 `/amora*` commands, `amora` TUI, `amora-core` CLI, and `settings.json` |
| **Chapter 7** | AI Adapters & Model Freedom | All 9 Tier-1 AI assistants, dual-signal detection, SHA-256 reconciliation, and model freedom |
| **Chapter 8** | Architecture Decision Records | Immutable ADRs documenting Amora's core architectural choices |
