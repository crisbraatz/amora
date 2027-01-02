---
title: Security & Engineering Invariants
description: Zero-warning and LTS/STS invariants, zero-execution SkillSpector scanning, subprocess and secret-redaction hardening, 5 on-demand security scanners, purity validation, and SLSA releases.
version: v1.0
locale: en-us
docSlug: security-and-invariants
chapter: 5
order: 5
---

> **Where we are in the story**: Great developer experience means nothing if generated code leaks secrets, pulls vulnerable packages, or ships with broken supply-chain provenance. This chapter documents the defense-in-depth invariants enforced across Amora and every repository it manages.

## 1. The Four Core Engineering Non-Negotiables

1. **Treat Warnings as Errors (`strict_zero` & Brownfield `no_new_warnings`)**: New projects enforce strict **0 warnings**. Adopted brownfield repos with pre-existing warnings use `no_new_warnings` so future work adds zero new warnings without forcing unrelated legacy churn.
2. **Stable LTS / STS Releases Only**: Pre-release channels (`alpha`, `beta`, `rc`, `preview`, `canary`, `next`, `nightly`, `dev`, `snapshot`) are blocked programmatically across SemVer checks, installers, and release checks. Adopted brownfield repos preserve legacy versions until `/amora-update`.
3. **Any Conversation Language, Strictly `en-US` On Disk**: Chat happens in your language while 100% of code, commits, tests, schemas, backlog items, and domain docs stay in `en-US`.
4. **Vendor, Cloud, Forge & Model Agnosticism**: Core logic never hardcodes cloud vendors, Git forges, UI frameworks, or model version numbers.

## 2. Zero-Execution Static Curation Security

External skills and docs curated by `skill-architect` are **never executed**:

- **Local Policy Pre-Gates**: Rejects symlinks, compiled binaries, `__pycache__`, and banned popularity leaderboard URLs.
- **Pinned Static Analysis**: Scans every source with pinned **NVIDIA SkillSpector `v2.14.0`** (`--no-llm`) to catch prompt injection, exfiltration, and tampering.
- **All-or-Nothing Condemnation**: Any blocking finding discards the entire candidate immediately.

## 3. Subprocess, Filesystem & Secret-Redaction Hardening

- **Safe Subprocess Execution**: All binaries (`git`, `python`, `uv`, scanners) execute via `execFile` with `shell: false`, explicit argument arrays, and `GIT_TERMINAL_PROMPT=0`.
- **Path Traversal Prevention**: Strict root containment checks reject `..` escapes and unauthorized symlinks.
- **Crash-Safe Atomic Persistence**: Temp-file + `fsync` + atomic `rename` protected by cross-platform lockdirs with stale-lock recovery.
- **Pre-Persistence Secret Sanitization**: Deterministically redacts private keys, API tokens, JWTs, `Bearer` headers, and embedded URL credentials before persisting checkpoints, handoffs, briefings, or backlog items.

## 4. On-Demand Multi-Layer Security Scanners (`amora-core security`)

Amora provisions **only the scanners applicable to each repository on demand**, reusing existing `PATH` binaries first and storing verified downloads cleanly under `~/.amora/tools/`:

| Scanner | Category | When Activated | Purpose |
| :--- | :--- | :--- | :--- |
| **Gitleaks** | Secrets | All repositories | Detects leaked secrets, keys, and tokens across diffs and full repos |
| **OSV-Scanner** | SCA / CVEs | Lockfiles / manifests | Scans dependency graphs against the Open Source Vulnerability database |
| **Opengrep** | SAST | Source code (30+ languages) | Open-source static analysis without login walls or telemetry |
| **Trivy** | Container & IaC | Dockerfiles, Compose, Terraform, K8s | Audits base images and infrastructure misconfigurations |
| **Zizmor** | CI Workflows | `.github/workflows/*.yml` | Detects GitHub Actions injection, unpinned tags, and excessive permissions |

Scanners wire cleanly into `/amora-project`, `/amora-work` & `/amora-backlog` `Execute` (diff-scoped), `/amora-audit` (full read-only scan), and `/amora-update` (pre/post OSV-Scanner CVE check).

## 5. Repository Purity & Supply-Chain Integrity

- **Purity Validation (`validate-purity`)**: Rejects Level 1 guides, ephemeral sessions, worktrees, `.sqlite` indexes, or symlinks inside `<repo>/.amora/`, and validates `project.json`, `test-tiers.json`, and complete Level 2 mirrors.
- **Verified Releases & SLSA Provenance**: Self-contained archives ship with deterministic `checksums.sha256`, `release-manifest.json`, and **SLSA Build Provenance Attestations** verified before installation or atomic self-update.
