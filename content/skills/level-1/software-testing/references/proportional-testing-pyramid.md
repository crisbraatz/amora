# Proportional Deterministic Testing Pyramid

Actionable guidance synthesized from Martin Fowler / Ham Vocke's Practical Test Pyramid.

## Core Rules

1. **Keep the Pyramid Proportional to the Product**:
   - **Unit tests (broad base)**: fast, isolated, pure tests covering domain rules, edge cases, parsers, and error handling.
   - **Integration / contract tests (middle)**: real boundaries (temp Git repos, local DBs, filesystem, CLI subprocesses, API schemas) verifying components work together.
   - **End-to-End tests (lean top)**: high-value critical user journeys verifying the full assembled system without duplicating unit permutations.
2. **Guarantee 100% Determinism**: Never depend on wall-clock sleeps, external internet flakiness, shared mutable temp folders, or test execution order. Every test must pass standalone and in parallel.
3. **Start Born Green on Day 1**: Even an initial project scaffold must ship with real passing smoke/health tests so automated pipelines never fail on empty test suites.
4. **Write Failing Regression Tests Before Fixing Bugs**: Reproduce defects in an automated test that fails before the fix and passes after, preventing regressions permanently.
5. **Assert Behavior, Not Private Implementation Details**: Test observable contracts, outputs, exit codes, and persisted state so refactoring internals does not break brittle mocks.

## Selective Test Tiers (`fast`, `affected`, `full`) & Cross-OS Expansion

As a codebase grows beyond a small script, organize verification into three deterministic tiers controlled from a single declarative configuration:

1. **Tag & Separate Test Categories**: Keep pure unit tests, area-scoped integration tests, end-to-end journeys, and a minimal **critical smoke set** clearly tagged/separated so each tier can run independently.
2. **Three Tiers**:
   - **`fast`** (inner loop & wave gates): static analysis (`warnings as errors`), build/typecheck, and pure unit tests (plus planner self-tests) completing in seconds.
   - **`affected`** (pre-finish verification & pull requests): maps changed Git paths deterministically to impacted test areas **plus** the mandatory critical smoke set; ignores pure documentation edits; **fails closed** by expanding to `full` whenever shared/infrastructure configs change, an unmapped source file changes, or the Git base ref cannot be resolved.
   - **`full`** (releases, tags, shared-infrastructure refactors, and explicit full checks): executes 100% of every layer and area (sharded in parallel when suites are large).
3. **Dynamic Timeout Derivation**: Derive run and pipeline timeouts from measured durations (`max(min, ceil(measured * safetyMultiplier)) + overhead`) in one config instead of arbitrary static timeouts.
4. **Linux-First Selective Cross-OS Matrix (Cross-Platform Products Only)**: For cross-platform software (CLIs, desktop apps, native SDKs, installers), default `affected` runs to Linux and expand to the full OS matrix (macOS, Windows, etc.) only when OS-sensitive files (`cross_os_triggers`), shared triggers, or the `full` tier are hit. Single-OS or server-only products keep a single platform without unnecessary matrix complexity.
5. **Stay Proportional**: Small scripts and tiny libraries keep lightweight `fast` / `affected` / `full` aliases without bloated sharding; introduce full area maps and smoke sets when the project has multiple layers or modules.
