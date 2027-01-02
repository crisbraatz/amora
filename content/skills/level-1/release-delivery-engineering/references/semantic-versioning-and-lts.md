# Semantic Versioning 2.0.0 and Stable LTS/STS Policy

Actionable guidance synthesized from the SemVer 2.0.0 Specification.

## Core Rules

1. **Follow `MAJOR.MINOR.PATCH` Strictly**:
   - **MAJOR**: incompatible API, CLI, or schema breaking changes.
   - **MINOR**: backward-compatible new functionality.
   - **PATCH**: backward-compatible bug fixes and security patches.
2. **Use Latest Stable LTS/STS Everywhere (Zero Exceptions)**: Never depend on, generate, or auto-install `alpha`, `beta`, `rc`, `canary`, `next`, or `nightly` versions — and never emit stale major versions from memory. Always verify and use the latest stable **LTS or STS** releases across every versioned artifact: languages, runtimes, SDKs, frameworks, libraries, packages, base images, build plugins, and every YAML/TOML/JSON automation or pipeline step/action definition (configuration and workflow files are production code).
3. **Treat Published Versions as Immutable**: Never overwrite or mutate an already-published version tag or release artifact; issue a new patch version instead.
4. **Guard Version Upgrades Deterministically**: Validate version strings with a strict SemVer parser that explicitly classifies and blocks pre-release suffixes unless in isolated testing.
