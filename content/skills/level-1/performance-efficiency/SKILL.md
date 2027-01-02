---
name: performance-efficiency
description: >-
  Optimizes algorithmic complexity, memory/CPU/battery/I/O efficiency, Core Web
  Vitals (LCP/INP/CLS), technical web SEO, and overload backpressure.
---

# Performance & Efficiency

Measurement-driven performance engineering skill covering runtimes, memory/CPU/battery budgets, Core Web Vitals, technical web SEO, and overload protection.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) relevant to the current project surface and task.

| Surface / Task Intent | Load Module |
| :--- | :--- |
| General — Profiling, algorithmic efficiency, memory, I/O, and caching | [addy-performance-opt](references/bundled/addy-performance-opt/GUIDE.md) |
| Web — Core Web Vitals optimization (LCP, INP, CLS) | [CLS](references/bundled/addy-core-web-vitals/references/CLS.md), [INP](references/bundled/addy-core-web-vitals/references/INP.md), [LCP](references/bundled/addy-core-web-vitals/references/LCP.md) |
| Web — Technical SEO, crawlability, metadata, and structured data | [STRUCTURED-DATA](references/bundled/addy-web-seo/references/STRUCTURED-DATA.md) |
| Backend / CLI / Distributed — Load shedding, timeouts, retries, and backpressure | [backpressure-and-budgets](references/backpressure-and-budgets.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
