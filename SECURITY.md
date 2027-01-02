# Security Policy

## Supported Versions

Security updates are provided for the latest stable release line of **Amora** (SemVer `X.Y.Z`, never pre-releases).

Internal maintainer tags matching `vX.Y.Z-rc.N` are strictly CI validation triggers that never publish a GitHub Release and are programmatically blocked by Amora's installers (`install.sh`, `install.ps1`) and updater (`amora --update`).

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public issue trackers or pull requests.

Instead, report vulnerabilities privately to the repository maintainer via GitHub Private Vulnerability Reporting on `crisbraatz/amora`, including:
- Affected version and operating system (`macOS`, `Linux`, or `Windows`).
- Clear reproduction steps or proof-of-concept demonstrating the issue.
- Potential impact (e.g., command injection, path traversal, secret leakage, or static security scanner bypass).

## Response Expectations

- Initial acknowledgment within **72 hours**.
- Triage and remediation plan within **7 days** for confirmed vulnerabilities.
- Coordinated disclosure after a patched stable release and verified SHA-256 release artifacts are published.

## Security Guarantees

- External skills and documentation curated by Amora's internal engine are never executed during discovery, staging, snapshotting, or validation.
- All curated sources undergo zero-execution static security analysis via pinned **NVIDIA SkillSpector (`v2.14.0`, `--no-llm`)** plus local policy pre-checks (symlink blocking, compiled binary blocking, prohibited leaderboard URL blocking).
- Subprocesses (`git`, `python`, `uv`) are invoked with `shell: false` and explicit argument arrays to prevent shell injection.
- Checkpoints, handoffs, backlog items, and Level 3 domain files are sanitized before persistence to prevent accidental credential leakage.
