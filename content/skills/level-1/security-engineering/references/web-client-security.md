# Web Client Security — XSS and HTTP Headers (OWASP)

Actionable guidance synthesized from the OWASP XSS Prevention and HTTP Security Headers Cheat Sheets.

## Core Rules

1. **Encode Output Contextually by Default**: Rely on auto-escaping templates/UI bindings; avoid dangerous raw-HTML sinks (`innerHTML`, `dangerouslySetInnerHTML`, `document.write`). When untrusted rich HTML is strictly required, sanitize with a vetted allowlist HTML sanitizer.
2. **Validate URLs Before Rendering in Links or Frames**: Allow only safe schemes (`https:`, `http:`, `mailto:`) and reject `javascript:` or untrusted `data:` URIs.
3. **Enforce Defense-in-Depth HTTP Security Headers**:
   - Strict `Content-Security-Policy` (nonce/hash-based scripts, `object-src 'none'`, `frame-ancestors` restriction).
   - `Strict-Transport-Security` (HSTS) over HTTPS.
   - `X-Content-Type-Options: nosniff`.
   - `Referrer-Policy: strict-origin-when-cross-origin` (or stricter).
   - Appropriate `Permissions-Policy` disabling unneeded browser sensors.
4. **Protect State-Changing Browser Requests Against CSRF**: Combine `SameSite` cookies with anti-CSRF tokens or verified custom-header/origin checks on cookie-authenticated endpoints.
