---
name: observability-reliability
description: >-
  Enforces vendor-agnostic observability with structured logs, metrics, traces,
  Golden Signals monitoring, and graceful reliability diagnostics.
---

# Observability & Reliability

Vendor-agnostic telemetry and reliability skill covering structured logging, metrics, distributed tracing, and actionable diagnostics.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current reliability or telemetry task.

| Task Intent | Load Module |
| :--- | :--- |
| Applying practical instrumentation and observability checklists | [addy-observability](references/bundled/addy-observability/GUIDE.md) |
| Designing vendor-neutral logs, metrics, and traces (OpenTelemetry) | [structured-telemetry-signals](references/structured-telemetry-signals.md) |
| Defining Golden Signals, actionable alerts, and diagnostic hygiene (Google SRE) | [reliability-and-diagnostics](references/reliability-and-diagnostics.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
