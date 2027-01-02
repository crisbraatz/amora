---
name: api-interface-contracts
description: >-
  Designs misuse-resistant APIs, IPC/CLI/library contracts, structured RFC 9457
  error responses, idempotency, and backward-compatible evolution.
---

# API & Interface Contracts

Technology-agnostic contract design skill for HTTP/RPC APIs, events, IPC, CLI JSON outputs, and public library boundaries.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current contract design task.

| Task Intent | Load Module |
| :--- | :--- |
| Designing clean, predictable API and public interface contracts | [addy-api-design](references/bundled/addy-api-design/GUIDE.md) |
| Eliminating footguns and enforcing secure-by-default ("pit of success") contracts | [sharp-edges](references/bundled/tob-sharp-edges-core/GUIDE.md), [auth-patterns](references/bundled/tob-sharp-edges-core/references/auth-patterns.md), [config-patterns](references/bundled/tob-sharp-edges-core/references/config-patterns.md), [crypto-apis](references/bundled/tob-sharp-edges-core/references/crypto-apis.md), [case-studies](references/bundled/tob-sharp-edges-core/references/case-studies.md) |
| Modeling structured, machine-readable error contracts (RFC 9457) | [structured-error-contracts](references/structured-error-contracts.md) |
| Designing safe, idempotent, and backward-compatible protocol semantics (RFC 9110) | [idempotency-and-compatibility](references/idempotency-and-compatibility.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
