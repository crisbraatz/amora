# Diataxis Documentation Architecture & READMEs

Actionable guidance synthesized from the Diataxis Documentation Framework.

## Core Rules

1. **Separate the Four Documentation Quadrants**:
   - **Tutorials**: guided, learning-oriented step-by-step journeys for newcomers.
   - **How-To Guides**: goal-oriented recipes solving concrete practical tasks.
   - **Reference**: accurate, terse technical lookup (CLI flags, APIs, schemas, config keys).
   - **Explanation**: conceptual architecture, design rationale, and trade-offs.
2. **Tailor `README.md` to Project Visibility**:
   - **Open-Source README**: clear value proposition, visual/demo preview if applicable, prerequisites, quick install/usage, architecture/docs links, contribution pointers (`CONTRIBUTING.md`), security reporting (`SECURITY.md`), and explicit license.
   - **Private / Internal README**: concise purpose, domain ownership, local setup & env vars (zero secrets), run/test commands, deployment/runbook pointers, and troubleshooting.
3. **Keep Docs Synchronized with Code**: Update affected docs in the same change as code changes so instructions never drift into lies.
