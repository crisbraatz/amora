---
name: release-delivery-engineering
description: >-
  Forge-agnostic release readiness covering EditorConfig and lint-as-error repo
  hygiene, SemVer 2.0.0 LTS/STS discipline, licensing, and SLSA reproducible
  build integrity.
---

# Release & Delivery Engineering

Forge- and cloud-agnostic release engineering skill covering repository hygiene (`.editorconfig`, formatting/lint-as-error gates), SemVer 2.0.0, LTS/STS stability, licensing, and reproducible build integrity.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current release or repository-hygiene task.

| Task Intent | Load Module |
| :--- | :--- |
| Running shipping, launch readiness, and Definition of Done checks | [addy-shipping-launch](references/bundled/addy-shipping-launch/GUIDE.md) |
| Choosing and validating open-source licenses | [licensing](references/bundled/tob-licensing-guide/references/licensing.md) |
| Setting up `.editorconfig`, formatting consistency, and lint-as-error gates | [editorconfig-and-lint-gates](references/editorconfig-and-lint-gates.md) |
| Applying Semantic Versioning 2.0.0 and LTS/STS stable dependency policy | [semantic-versioning-and-lts](references/semantic-versioning-and-lts.md) |
| Ensuring reproducible builds, SHA-256 checksums, and SLSA provenance | [reproducible-builds-and-integrity](references/reproducible-builds-and-integrity.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
