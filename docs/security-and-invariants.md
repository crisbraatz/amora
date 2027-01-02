# Chapter 5 — Security & Engineering Invariants

> **Where we are in the story**: Great developer experience means nothing if generated code leaks secrets, pulls vulnerable packages, or ships with broken supply-chain provenance. This chapter documents the non-negotiable engineering invariants and defense-in-depth controls enforced across both Amora itself and every repository it manages.

---

## 1. The Four Core Engineering Non-Negotiables

1. **Treat Warnings as Errors (`strict_zero` & Brownfield `no_new_warnings`)**:
   - Amora itself (`eslint . --max-warnings=0`, `tsc --noEmit`) and all greenfield projects (`new`) enforce strict **0 warnings** (`warning_policy: "strict_zero"`).
   - Adopted legacy brownfield repositories (`onboard`) with pre-existing warnings use `warning_policy: "no_new_warnings"`, preventing new warnings on touched/created files without forcing unrelated legacy warning cleanup during feature delivery.
2. **Stable LTS / STS Releases Only (with Brownfield Legacy Preservation)**:
   - Pre-release channels (`alpha`, `beta`, `rc`, `preview`, `canary`, `next`, `nightly`, `dev`, `snapshot`) are blocked programmatically across SemVer validation (`src/shared/semver.ts`), runtime environment checks, daily release checks, installer verification, and CI release tags.
   - New projects, newly introduced libraries, and `/amora-update` target latest stable LTS/STS across runtimes, packages, base images, and CI workflows. Onboarded legacy repositories preserve their pinned versions until the team explicitly upgrades via `/amora-update`.
3. **Any Conversation Language, Strictly `en-US` On Disk**:
   - Users converse in whichever language they prefer (`en-US`, `pt-BR`, `es`, etc.), while 100% of on-disk code, comments, tests, schemas, commits, backlog items, ADRs, and Level 2/3 skills stay standardized in `en-US`.
4. **Strict Vendor, Cloud, Forge & Model Agnosticism**:
   - `src/` and `content/` never hardcode cloud providers, container orchestrators, Git hosting forges, UI frameworks, or AI model version numbers. (`.github/workflows/` applies exclusively to building, testing, and releasing `crisbraatz/amora` itself.)

---

## 2. Zero-Execution Static Curation Security

External skills and documentation fetched by Amora's embedded `skill-architect` are **never executed** during discovery, staging, snapshotting, bundling, or validation:

1. **Local Policy Pre-Gates**: Rejects symbolic links, compiled binaries, `__pycache__` artifacts, and banned unvetted aggregator/leaderboard URLs before staging.
2. **Mandatory Pinned Static Analysis**: Scans every candidate source with pinned **NVIDIA SkillSpector `v2.14.0`** (`--require-skillspector --no-llm`) to detect prompt injection, exfiltration payloads, supply-chain tampering, and hidden instructions.
3. **SHA-256 Audited Baselines**: When official documentation contains human-reviewed false positives (e.g., illustrative security docs), any baseline allowance is verified by SHA-256 on every validation pass.

---

## 3. Subprocess, Filesystem & Secret-Redaction Hardening

- **Safe Subprocess Execution**: Every external binary (`git`, `python`, `uv`, `tar`, `skillspector`, security scanners) executes via `execFile` with `shell: false`, explicit argument arrays, `windowsHide: true`, and `GIT_TERMINAL_PROMPT=0` — eliminating shell-injection vectors and interactive hangs.
- **Path Traversal Prevention**: All filesystem reads/writes enforce root containment checks (`assertPathWithinRoot`) rejecting `..` escapes and unauthorized symlinks.
- **Crash-Safe Atomic Persistence**: Critical JSON and Markdown writes use temp-file + `fsync` + atomic `rename`, serialized across concurrent processes via cross-platform `lockdir` locks with automatic stale-lock recovery.
- **Pre-Persistence Secret Sanitization (`src/core/security/sanitizer.ts`)**: Before writing session checkpoints, `handoff.md`, task briefings, backlog files, or Level 3 summaries, Amora deterministically redacts private keys, cloud/API provider tokens, JWTs, `Authorization` / `Bearer` credentials, embedded URL passwords, and secret assignments while preserving documentation placeholders (`<YOUR_KEY>`, `${ENV_VAR}`).

---

## 4. On-Demand Multi-Layer Security Scanners (`amora-core security`)

To keep Amora's global installation fast and lightweight while delivering real static and supply-chain security across any tech stack, Amora provisions **only the scanners applicable to each repository on demand**:

| Scanner | Category | When Activated | Purpose |
| :--- | :--- | :--- | :--- |
| **Gitleaks** | Secrets | All repositories | Detects leaked secrets, keys, and tokens across diffs and full repos |
| **OSV-Scanner** | SCA / CVEs | Repositories with lockfiles / manifests | Scans dependency graphs against the Open Source Vulnerability database |
| **Opengrep** | SAST | Repositories with source code (30+ languages) | Open-source static code analysis with zero login walls or telemetry requirements |
| **Trivy** | Container & IaC | Only when Dockerfiles, Compose, Terraform, or K8s manifests exist | Audits container base images and infrastructure-as-code misconfigurations |
| **Zizmor** | CI Workflows | Only when `.github/workflows/*.yml` exists | Detects GitHub Actions template injection, cache poisoning, and over-privileged tokens |

### How On-Demand Provisioning & Wiring Work
- **Zero Duplicate Bloat**: `amora-core security detect` checks `PATH` first and reuses already-installed binaries before provisioning missing tools.
- **SHA-256-Verified Provisioning**: `amora-core security ensure` downloads missing scanner binaries from official GitHub Releases, verifies checksums, and stores them cleanly inside `~/.amora/tools/` (deleted completely on global uninstall via the `amora` TUI **Uninstall** tab).
- **Normalized Findings & Secret Redaction**: `amora-core security run --mode <diff|full>` runs strictly read-only, redacts matched secrets, and emits normalized `fix` findings (`high` / `medium` / `low`).
- **Command Wiring**:
  - `/amora-project`: verifies greenfield scaffolds (`new`) or maps existing posture read-only (`onboard`).
  - `/amora-work` & `/amora-backlog` `Execute`: runs diff-scoped scanners inside the Independent Verifier gate.
  - `/amora-audit`: runs a full read-only scan mapping findings to prioritized `fix` items for user approval.
  - `/amora-update`: runs **OSV-Scanner** pre- and post-bump to confirm CVEs are resolved without introducing regressions.

---

## 5. Repository Purity Invariant (`validate-purity`)

`amora-core project validate-purity --repo "<repo>"` programmatically enforces that `<repo>/.amora/` contains **only concrete, committed project artifacts**:

- Rejects any Level 1 skills, ephemeral session files (`sessions/`, `worktrees/`, `checkpoints.jsonl`, `handoff.md`), local SQLite databases (`*.sqlite`), or symbolic links inside `<repo>/.amora/`.
- Validates `<repo>/.amora/project.json` schema integrity and `<repo>/.amora/test-tiers.json` (when present).
- Verifies that every `<repo>/.amora/skills/level-2/<name>/` directory is a complete Option A mirror (`SKILL.md`, `manifest.json`, `references/`, `upstream/`, `tests/`).

---

## 6. Supply-Chain Release Integrity

- **Clean, Self-Contained Archives**: `scripts/build-release.mjs` excludes `dev-skills/`, `tests/`, `.github/`, and `node_modules/` from release packages (`dist/src/cli/index.js` is bundled into a single standalone ESM file via `esbuild`), generating deterministic `checksums.sha256` and `release-manifest.json`.
- **Verified Installation & Atomic Self-Update**: `installers/install.sh`, `installers/install.ps1`, and the `amora` TUI **Update** tab verify SHA-256 digests before extraction and refuse pre-release versions.
- **CI Security Gate**: `.github/workflows/ci.yml` executes a mandatory `Security` job (**Gitleaks**, **OSV-Scanner**, **Opengrep**, **Zizmor**) gated into `CI Gate`.
- **SLSA Build Provenance & Immutable Main-Only Promotion**: `.github/workflows/release.yml` enforces `HEAD` ancestry on `origin/main` (`vX.Y.Z-rc.N`), verifies Linux, macOS, and Windows matrices, attaches **SLSA Build Provenance Attestations** (`actions/attest-build-provenance@v4`) to both release archives, and atomically promotes immutable `vX.Y.Z` stable releases.

---

**Previous: [← Chapter 4 — Three-Tier Private Skill Architecture](skills-architecture.md) · Next: [Chapter 6 — Commands, TUI, Engine CLI & Configuration Reference →](commands-reference.md)**
