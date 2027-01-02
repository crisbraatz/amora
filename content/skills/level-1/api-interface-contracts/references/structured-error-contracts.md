# Structured Error Contracts (RFC 9457)

Actionable guidance synthesized from IETF RFC 9457 (Problem Details for HTTP APIs).

## Core Rules

1. **Return Consistent Machine-Readable Error Payloads**: Standardize error objects across all endpoints and CLI JSON commands with stable fields: `type` (stable error code/URI), `title` (short summary), `status` (numeric/category code), `detail` (safe, actionable explanation), and optional `instance` / field-level validation entries.
2. **Never Leak Internal Secrets or Stack Traces**: Omit SQL queries, internal file paths, tokens, and raw stack traces from external error responses; correlate detailed internal logs using an opaque request/correlation ID.
3. **Distinguish Client Errors from Server/System Failures**: Clearly separate malformed input (`400`/`422`), authentication (`401`), authorization (`403`), missing resource (`404`), conflict/state mismatch (`409`), rate limits (`429`), and transient server/dependency failures (`5xx`) so callers know whether retrying is safe.
4. **Keep Error Codes Stable**: Treat machine-readable error `type`/code values as part of the public contract; changing them breaks automated clients.
