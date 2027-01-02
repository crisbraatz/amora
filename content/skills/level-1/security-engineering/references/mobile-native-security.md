# Mobile Native Security (OWASP MASVS)

Actionable guidance synthesized from the OWASP Mobile Application Security Verification Standard (MASVS).

## Core Rules

1. **Use OS Hardware-Backed Secure Storage**: Store tokens, keys, and sensitive user data exclusively in iOS Keychain / Android Keystore (with appropriate accessibility and biometric/device-unlock protection) — never in plaintext preferences, unencrypted files, or shared external storage.
2. **Enforce Modern TLS and Network Hygiene**: Require HTTPS/TLS 1.2+ (disable cleartext traffic via iOS ATS / Android Network Security Config), validate server certificates strictly, and avoid logging sensitive payloads.
3. **Harden Platform IPC, WebViews, and Deep Links**: Validate all incoming deep link / universal link parameters as untrusted input, restrict exported components/intents, disable unnecessary WebView file/JS bridges, and clear sensitive clipboard/snapshot caches when backgrounding.
4. **Keep Secrets Off Client Binaries**: Never embed private API secrets or signing keys in mobile app bundles; authenticate via per-user tokens exchanged through a backend.
