# Configuration and Runtime Boundaries (Twelve-Factor)

Actionable guidance synthesized from The Twelve-Factor App specification.

## Core Rules

1. **Strict Separation of Code and Configuration**: Never hardcode environment-specific URLs, credentials, paths, or deployment toggles in source code. Load runtime config from explicit config files or environment variables validated at startup.
2. **Declare and Isolate Dependencies Explicitly**: Pin deterministic dependency ranges in lockfiles and never rely on undocumented ambient global packages.
3. **Treat Backing Services as Attached Resources**: Access databases, caches, queues, and external APIs via configurable endpoints/adapters so local tests can swap in temporary or fake implementations cleanly.
4. **Fail Fast and Shut Down Gracefully**: Validate required configuration immediately at boot with clear diagnostics; handle `SIGINT`/`SIGTERM` by flushing writes, releasing locks, and terminating child processes cleanly.
5. **Keep Dev, Test, and Prod Parities Tight**: Minimize divergence between local verification and production execution so bugs surface deterministically before release.
