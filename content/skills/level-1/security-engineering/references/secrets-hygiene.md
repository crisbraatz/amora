# Secrets Management and Hygiene (OWASP)

Actionable guidance synthesized from the OWASP Secrets Management Cheat Sheet.

## Core Rules

1. **Zero Hardcoded Secrets**: Never commit API keys, passwords, private keys, signing secrets, or connection strings with credentials to source code, tests, fixtures, documentation, or skills.
2. **Inject Secrets via Secure Runtime Channels**: Load secrets from secret managers, OS keychains, or protected runtime environment variables — never via CLI flags or query parameters.
3. **Sanitize Logs, Errors, and Persisted Artifacts**: Redact authorization headers, tokens, PEM blocks, and secret fields before writing logs, telemetry, checkpoints, or error payloads.
4. **Support Seamless Rotation and Scoped Lifetimes**: Design credentials so keys can be rotated without downtime, prefer short-lived scoped tokens over static master keys, and avoid fallback default secrets.
