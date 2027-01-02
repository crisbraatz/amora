---
name: security-engineering
description: >-
  Full-spectrum security engineering covering authorization, authentication,
  input validation, cryptography, secrets hygiene, insecure defaults, threat
  modeling, Web XSS/headers, API/SSRF, mobile MASVS, and supply chain.
---

# Security Engineering

Full-spectrum, technology-agnostic security skill covering Core, Web, API/Backend, Native Mobile (iOS/Android), Desktop/CLI, Cryptography, Supply Chain, and Safe Logging. Amora's engine handles orchestration.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Load **only** the module(s) relevant to the current threat surface and task.

| Surface / Task Intent | Load Module |
| :--- | :--- |
| Core — Application hardening patterns and checklists | [addy-security-hardening](references/bundled/addy-security-hardening/GUIDE.md) |
| Core — Threat modeling asset and control enumeration | [security-controls-and-assets](references/bundled/openai-threat-controls/references/security-controls-and-assets.md) |
| Core — Auditing for insecure defaults (fail-open, weak crypto, fallback secrets, debug flags) | [debug-features](references/bundled/tob-insecure-defaults/references/debug-features.md), [default-credentials](references/bundled/tob-insecure-defaults/references/default-credentials.md), [fail-open-security](references/bundled/tob-insecure-defaults/references/fail-open-security.md), [fallback-secrets](references/bundled/tob-insecure-defaults/references/fallback-secrets.md), [permissive-access](references/bundled/tob-insecure-defaults/references/permissive-access.md), [weak-crypto](references/bundled/tob-insecure-defaults/references/weak-crypto.md) |
| Core — Authorization, access control, and IDOR/BOLA prevention | [authorization-access-control](references/authorization-access-control.md) |
| Core — Authentication, sessions, and credential throttling | [authentication-and-sessions](references/authentication-and-sessions.md) |
| Core — Input validation, allowlisting, and injection prevention | [input-and-injection-defense](references/input-and-injection-defense.md) |
| Core — Secrets hygiene and zero-leak credential handling | [secrets-hygiene](references/secrets-hygiene.md) |
| Core — Cryptographic storage and password hashing (Argon2id/scrypt/bcrypt) | [cryptography-and-passwords](references/cryptography-and-passwords.md) |
| Web — XSS prevention, output encoding, CSP, and HTTP security headers | [web-client-security](references/web-client-security.md) |
| API / Backend — REST security, rate limiting, mass assignment, and SSRF defense | [api-and-ssrf-security](references/api-and-ssrf-security.md) |
| Mobile Native (iOS/Android) — OWASP MASVS secure storage, TLS, IPC, and deep links | [mobile-native-security](references/mobile-native-security.md) |
| All — Vulnerable dependency management, NIST SSDF supply chain, and safe logging | [supply-chain-and-secure-logging](references/supply-chain-and-secure-logging.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
