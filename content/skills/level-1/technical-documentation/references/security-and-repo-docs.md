# Security Disclosure & Repository Governance Docs (RFC 9116)

Actionable guidance synthesized from IETF RFC 9116.

## Core Rules

1. **Ship `SECURITY.md` with Clear Reporting Channels**: State supported versions, private vulnerability reporting instructions (avoiding public issue trackers for unpatched security bugs), expected response timelines, and safe-harbor/coordinated disclosure expectations.
2. **Ship `CONTRIBUTING.md` for Collaborative Repos**: Document exact local prerequisites, setup, lint/typecheck/test commands (`warnings as errors`), commit conventions, and review expectations concisely.
3. **Include Explicit `LICENSE` File**: Every open-source repository must include a standard SPDX-recognized license file at the repository root matching package metadata.
4. **Use Canonical Contact & Policy Metadata**: Where web services expose `/.well-known/security.txt`, follow RFC 9116 required fields (`Contact`, `Expires`) with valid future expiration dates.
