# Authentication and Session Security (OWASP)

Actionable guidance synthesized from the OWASP Authentication Cheat Sheet.

## Core Rules

1. **Protect Credential Transport and Verification**: Require TLS for all credential exchanges, compare secrets/tokens in constant time, and return generic authentication failure messages that avoid account enumeration.
2. **Throttle Brute-Force and Credential Stuffing**: Apply rate limiting, progressive delays, or lockouts on authentication, password reset, and MFA verification endpoints.
3. **Generate High-Entropy Session Identifiers**: Use a CSPRNG (at least 128 bits of entropy) for session tokens; rotate session IDs immediately upon login or privilege elevation and invalidate server-side sessions on logout.
4. **Harden Session Cookies**: Set `HttpOnly`, `Secure`, and appropriate `SameSite` (`Lax`/`Strict`) flags with explicit idle and absolute expiration timeouts.
5. **Support MFA for Sensitive or Administrative Flows**: Prefer phishing-resistant MFA (WebAuthn/passkeys) or TOTP over SMS wherever accounts hold elevated privileges or sensitive data.
