# Cryptographic Storage and Password Hashing (OWASP)

Actionable guidance synthesized from the OWASP Cryptographic Storage and Password Storage Cheat Sheets.

## Core Rules

1. **Never Roll Custom Cryptography**: Use vetted, standard platform libraries and modern primitives only (e.g., AES-256-GCM or ChaCha20-Poly1305 for authenticated symmetric encryption; Ed25519/ECDSA/RSA-OAEP for asymmetric operations; SHA-256/SHA-3 for integrity).
2. **Ban Broken Algorithms**: Never use MD5, SHA-1, DES, 3DES, RC4, or ECB mode for security-sensitive hashing or encryption.
3. **Hash Passwords with Memory-Hard KDFs**: Store user passwords exclusively using **Argon2id** (preferred), `scrypt`, or `bcrypt` with unique per-password cryptographic salts and OWASP-recommended work factors. Never store plaintext or plain SHA-256 hashed passwords.
4. **Use CSPRNGs for All Security Values**: Generate nonces, IVs, salts, keys, and tokens exclusively with cryptographically secure random generators (`crypto.randomBytes`, `secrets.token_bytes`, OS CSPRNG) — never `Math.random()`.
5. **Separate Keys from Ciphertext**: Never reuse nonces/IVs with the same key in AEAD modes, and store encryption keys outside the encrypted data store.
