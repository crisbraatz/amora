# Data Privacy and Retention (NIST Privacy Framework)

Actionable guidance synthesized from the NIST Privacy Framework.

## Core Rules

1. **Practice Strict Data Minimization**: Collect and store only the minimum personal or sensitive data strictly required to fulfill the stated business requirement.
2. **Classify Sensitivity Explicitly**: Separate public metadata, operational telemetry, personal identifiable information (PII), and credentials so each class receives proportional encryption, access control, and logging restrictions.
3. **Define Retention and Deletion Lifecycles**: Every persisted dataset must have a clear retention policy and a deterministic deletion/anonymization path (ensuring derived caches, backups, and indexes honor deletion requests).
4. **Keep Ephemeral State Out of Permanent History**: Never persist transient session transcripts, debugging dumps, or raw user inputs inside shared repositories or long-lived audit logs unless explicitly required and sanitized.
