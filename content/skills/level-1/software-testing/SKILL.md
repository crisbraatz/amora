---
name: software-testing
description: >-
  Guides test-driven development, property-based invariant testing, and a
  proportional deterministic testing pyramid across all software types.
---

# Software Testing

Technology-agnostic testing discipline covering TDD, property-based invariant testing, and a proportional deterministic test pyramid.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current testing task.

| Task Intent | Load Module |
| :--- | :--- |
| Applying red-green-refactor Test-Driven Development | [addy-tdd](references/bundled/addy-tdd/GUIDE.md) |
| Writing property-based tests for parsers, serializers, validators, and invariants | [tob-property-based-testing](references/bundled/tob-property-based-testing/GUIDE.md) |
| Designing the right mix of unit, integration, contract, and E2E tests | [proportional-testing-pyramid](references/proportional-testing-pyramid.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
