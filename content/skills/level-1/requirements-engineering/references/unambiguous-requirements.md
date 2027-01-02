# Unambiguous Requirements Specification (RFC 2119)

Actionable guidance synthesized from IETF RFC 2119 (BCP 14).

## Core Rules

1. **Use Normative Keywords Deliberately**:
   - **MUST / MUST NOT**: Absolute requirement or absolute prohibition. Failure to satisfy breaks acceptance.
   - **SHOULD / SHOULD NOT**: Strong default with valid, documented exceptions only when trade-offs are explicitly weighed.
   - **MAY**: Truly optional behavior; consumers and callers must not assume it is always present.
2. **Eliminate Vague Quantifiers**: Replace subjective words ("fast", "user-friendly", "scalable", "robust") with measurable bounds (latency ceiling, supported platforms, concrete failure behavior, deterministic exit code).
3. **Separate Functional and Non-Functional Requirements**: Capture user-visible capabilities separately from operational constraints (security, privacy, offline support, OS compatibility, resource limits).
4. **State Explicit Out-of-Scope Boundaries**: List what is intentionally excluded in the current release so scope creep is caught during Plan Big before code is written.
5. **Define Edge Cases and Failure Modes Up Front**: For every trigger, specify both the happy path and the exact rejection, timeout, empty-state, and recovery behavior.
