---
name: requirements-engineering
description: >-
  Guides product discovery, spec-first engineering, unambiguous RFC 2119
  requirements, and testable Given/When/Then acceptance criteria across all
  software types.
---

# Requirements Engineering

Domain-agnostic requirements discovery and specification skill. Amora's orchestration engine controls all user interviews, checkpoints, and approval gates; use these modules purely for domain rigor.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current task.

| Task Intent | Load Module |
| :--- | :--- |
| Structuring specification-first plans before implementation | [addy-spec-driven](references/bundled/addy-spec-driven/GUIDE.md) |
| Applying product discovery frameworks and idea refinement criteria | [frameworks](references/bundled/addy-idea-refine-knowledge/frameworks.md), [refinement-criteria](references/bundled/addy-idea-refine-knowledge/refinement-criteria.md), [examples](references/bundled/addy-idea-refine-knowledge/examples.md) |
| Writing unambiguous requirement levels (`MUST`, `SHOULD`, `MAY`) | [unambiguous-requirements](references/unambiguous-requirements.md) |
| Authoring testable `Given / When / Then` acceptance criteria | [given-when-then-acceptance](references/given-when-then-acceptance.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
