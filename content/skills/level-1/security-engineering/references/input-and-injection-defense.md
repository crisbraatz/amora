# Input Validation and Injection Defense (OWASP)

Actionable guidance synthesized from the OWASP Input Validation Cheat Sheet.

## Core Rules

1. **Validate on the Server/Trusted Boundary with Strict Allowlists**: Treat all external input (HTTP params, JSON bodies, files, CLI args, env vars, webhooks) as untrusted. Validate type, format, length, range, and allowed character sets before use.
2. **Use Parameterized Interfaces to Eliminate Injection**:
   - Database queries: parameterized queries / prepared statements only (never string concatenation).
   - OS commands: `execFile`/`spawn` with argument arrays and `shell: false` (never interpolated shell strings).
   - File paths: canonicalize paths (`resolve`) and assert containment within the expected root directory (prevent path traversal `../` and symlink escapes).
3. **Validate File Uploads Safely**: Verify size limits, inspect content/magic headers rather than trusting filename extensions alone, store outside executable web roots with generated filenames, and disable archive slip (`../` inside zips/tarballs).
4. **Canonicalize Before Checking**: Normalize Unicode and encodings before running allowlist checks so encoded variants cannot bypass validation.
