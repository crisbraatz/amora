# API and SSRF Security (OWASP)

Actionable guidance synthesized from the OWASP REST Security and SSRF Prevention Cheat Sheets.

## Core Rules

1. **Enforce Strict Schema & Content-Type Validation**: Validate `Content-Type` headers, enforce request size limits, and bind only explicitly allowlisted fields to domain models (preventing mass assignment / over-posting).
2. **Apply Rate Limiting and Quotas**: Protect public and authenticated endpoints against abuse, scraping, and resource exhaustion with per-principal/IP throttling and bounded query depths.
3. **Defend Against Server-Side Request Forgery (SSRF)**:
   - Whenever server code fetches a user-influenced URL, enforce an explicit scheme (`https:`) and domain/host allowlist.
   - Resolve DNS and block loopback (`127.0.0.0/8`, `::1`), RFC 1918 private ranges, link-local (`169.254.0.0/16` cloud metadata ranges), and disable/re-validate HTTP redirects.
4. **Configure CORS Strictly**: Never combine `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true`, and never blindly reflect untrusted `Origin` headers.
