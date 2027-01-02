# Monitoring and Reliability Diagnostics (Google SRE)

Actionable guidance synthesized from Google SRE: Monitoring Distributed Systems.

## Core Rules

1. **Track the Four Golden Signals**: For services and APIs, measure **Latency** (separating successful vs. failed requests), **Traffic**, **Errors**, and **Saturation** (CPU, memory, disk, queue depth).
2. **Make Alerts Symptom-Based and Actionable**: Alert on user-visible degradation or imminent exhaustion, never on noisy low-level fluctuations that require no human action.
3. **Design Clear Health & Diagnostic Entrypoints**: Expose lightweight health checks (liveness vs. readiness) for services and deterministic `--doctor` / status checks for CLIs and local tools.
4. **Degrade Gracefully Under Partial Failure**: Keep core paths working when optional integrations or network checks fail (fail-open only for non-security optional features; fail-closed for security checks).
