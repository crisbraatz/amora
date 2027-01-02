---
name: technical-documentation
description: >-
  Guides living documentation, Diataxis information architecture, open-source
  vs. private READMEs, Keep a Changelog, ADRs, and RFC 9116 security
  disclosure.
---

# Technical Documentation

Documentation architecture and maintenance skill covering READMEs (open-source vs. private), Diataxis quadrants, `CHANGELOG.md`, ADRs, and security disclosure policies.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current documentation task.

| Task Intent | Load Module |
| :--- | :--- |
| Writing maintainable living docs and ADRs alongside code changes | [addy-docs-adrs](references/bundled/addy-docs-adrs/GUIDE.md) |
| Structuring docs via Diataxis and crafting open-source vs. private READMEs | [documentation-architecture](references/documentation-architecture.md) |
| Maintaining human-readable `CHANGELOG.md` entries (Keep a Changelog 1.1.0) | [changelog-discipline](references/changelog-discipline.md) |
| Authoring `SECURITY.md`, `CONTRIBUTING.md`, and vulnerability disclosure docs | [security-and-repo-docs](references/security-and-repo-docs.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
