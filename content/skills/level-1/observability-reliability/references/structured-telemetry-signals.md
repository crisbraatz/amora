# Structured Telemetry Signals (OpenTelemetry)

Actionable guidance synthesized from CNCF OpenTelemetry Signals Concepts.

## Core Rules

1. **Choose the Right Signal for Each Question**:
   - **Logs**: discrete, structured timestamped events (JSON in services; clean stderr diagnostics in CLIs) with severity, component, and correlation/trace IDs.
   - **Metrics**: low-cardinality numeric aggregates (counters, gauges, histograms) for trends, SLIs, and resource budgets — never put unbounded IDs (user IDs, URLs) in metric labels.
   - **Traces**: end-to-end causal spans across async/network boundaries showing exactly where latency or failure originated.
2. **Keep Instrumentation Vendor-Neutral**: Emit standard structured formats and OpenTelemetry semantic conventions so operators can route telemetry to any backend without rewriting application code.
3. **Propagate Correlation Context**: Carry a single request/session correlation ID across internal calls, background jobs, and error responses so failures can be reconstructed in seconds.
4. **Never Log Sensitive Material**: Redact credentials, tokens, and PII at the logger boundary before serialization.
