# Reproducible Builds and Artifact Integrity (SLSA v1.0)

Actionable guidance synthesized from the OpenSSF SLSA v1.0 Specification.

## Core Rules

1. **Build Deterministically from Locked Inputs**: Build release artifacts from clean, version-controlled source trees and frozen lockfiles (`npm ci` or equivalent), excluding development-only files, caches, and local secrets.
2. **Publish Cryptographic Checksums for Every Artifact**: Generate `checksums.sha256` alongside every tarball/zip/binary release and verify exact SHA-256 digests in installers and updaters before extracting or replacing files.
3. **Apply Atomic Swaps with Rollback**: Stage updates into a temporary directory, verify checksums and manifest integrity, and swap atomically so an interrupted download or failed verification never corrupts an existing installation.
4. **Keep Delivery Tooling Decoupled from Core Logic**: Keep build/packaging scripts runnable locally via standard runtime tools so release packaging never depends solely on proprietary CI magic.
