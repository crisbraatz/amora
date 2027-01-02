# Supply Chain Security and Safe Logging (OWASP & NIST SSDF)

Actionable guidance synthesized from OWASP Vulnerable Dependency Management, OWASP Logging Cheat Sheets, and NIST SP 800-218 (SSDF).

## Core Rules

1. **Enforce Stable LTS/STS and Lockfile Integrity**: Depend exclusively on stable LTS/STS runtimes and pinned lockfile versions (never alpha/beta/RC/nightly in production); verify cryptographic checksums on downloaded binaries and release archives.
2. **Audit and Minimize Third-Party Dependencies**: Prefer standard library capabilities over unnecessary third-party packages; run automated vulnerability audits and remove unused dependencies promptly.
3. **Log Security Events Safely Without Leaking Sensitive Data**:
   - Log authentication failures, access-control denials, configuration changes, and critical errors with timestamps, actor IDs, and correlation IDs.
   - Never log passwords, session tokens, API keys, payment data, or unredacted PII.
   - Neutralize newlines/control characters (or use structured JSON logging) to prevent log forging/injection.
4. **Verify Build and Review Gates (NIST SSDF)**: Enforce static security analysis, independent code review, and automated test verification prior to every release.
