# W3C WCAG 2.2 AA Normative Standard

Actionable guidance synthesized from the W3C WCAG 2.2 Recommendation.

## Core Rules

1. **Perceivable Contrast & Semantics**:
   - Maintain minimum contrast `4.5:1` for normal text and `3:1` for large text (`>= 18pt` / `14pt bold`) and UI components/graphical focus indicators.
   - Never convey meaning by color alone; pair color with text labels, icons, or patterns.
   - Provide concise text alternatives for informative images and mark decorative graphics hidden from assistive tech.
2. **Operable Keyboard & Focus Discipline**:
   - Every interactive control must be reachable and operable via keyboard alone with logical tab order and zero keyboard traps.
   - Render unmistakable `:focus-visible` indicators that are not obscured by sticky headers, footers, or overlays (WCAG 2.2 Focus Not Obscured).
   - Provide single-pointer alternatives for any drag-and-drop movement (WCAG 2.2 Dragging Movements).
   - Enforce minimum target sizes (`>= 24x24 CSS px` minimum; aim for `44x44` on touch).
3. **Understandable Forms & Errors**:
   - Associate every input with an explicit programmatic label (never placeholder-only).
   - Announce validation errors clearly next to the offending field and describe how to fix them; avoid redundant re-entry of already-supplied data.
4. **Robust Native Semantics First**:
   - Prefer native `<button>`, `<a>`, `<input>`, `<dialog>`, and OS-native controls over custom `<div>` widgets with bolted-on ARIA.
