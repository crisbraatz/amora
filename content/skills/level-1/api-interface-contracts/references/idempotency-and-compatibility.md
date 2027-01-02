# Idempotency and Protocol Semantics (RFC 9110)

Actionable guidance synthesized from IETF RFC 9110 (HTTP Semantics).

## Core Rules

1. **Respect Safe and Idempotent Semantics**:
   - Read operations (`GET`, `HEAD`, read-only CLI queries) must be side-effect-free.
   - Update/delete operations (`PUT`, `DELETE`) must be idempotent when retried.
   - Non-idempotent creation/mutation operations (`POST`, state transitions) should accept an explicit client-supplied idempotency key when network retries or duplicate submissions can occur.
2. **Evolve Contracts Additively**: Add optional fields rather than renaming, removing, or changing the type of existing fields. Require explicit versioning and deprecation periods for breaking changes.
3. **Validate Strict Schemas at Boundaries**: Reject unknown or malformed fields cleanly at ingress (preventing mass assignment and silent typo bugs), and enforce explicit pagination/limits on collection endpoints.
4. **Use Explicit Concurrency Controls**: Protect concurrent updates with optimistic concurrency tokens (`ETag` / `If-Match` or version counters) returning deterministic conflict errors instead of silent lost updates.
