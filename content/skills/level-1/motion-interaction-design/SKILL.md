---
name: motion-interaction-design
description: >-
  Guides library-agnostic fluid motion, micro-interactions, choreography,
  gesture responsiveness, 60/120fps compositor performance, and
  prefers-reduced-motion accessibility.
---

# Motion & Interaction Design

Library-agnostic motion and micro-interaction craft skill for Web, Mobile, and Desktop surfaces. Never assume a specific animation library; Amora's engine handles orchestration.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current UI motion task.

| Task Intent | Load Module |
| :--- | :--- |
| Choosing easing curves, durations, and micro-interaction recipes | [RECIPES](references/bundled/emil-design-eng-recipes/RECIPES.md), [TECHNIQUES](references/bundled/emil-design-eng-recipes/TECHNIQUES.md) |
| Choreographing multi-element sequences, staggers, and view transitions | [choreograph-recipes](references/bundled/emil-choreograph-recipes/RECIPES.md) |
| Auditing, fixing, interrupting, optimizing, or trimming existing animations | [AUDIT](references/bundled/emil-improve-anim-refs/AUDIT.md), [FIND](references/bundled/emil-improve-anim-refs/FIND.md), [INTERRUPT](references/bundled/emil-improve-anim-refs/INTERRUPT.md), [PERFORMANCE](references/bundled/emil-improve-anim-refs/PERFORMANCE.md), [REMOVE](references/bundled/emil-improve-anim-refs/REMOVE.md) |
| Designing responsive touch, drag, swipe, and pointer gestures | [emil-gestures](references/bundled/emil-gestures/GUIDE.md) |
| Establishing spatial continuity and physics-based motion curves | [spatial-continuity-and-physics](references/spatial-continuity-and-physics.md) |
| Guaranteeing GPU compositor 60/120fps and `prefers-reduced-motion` safety | [compositor-and-reduced-motion](references/compositor-and-reduced-motion.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
