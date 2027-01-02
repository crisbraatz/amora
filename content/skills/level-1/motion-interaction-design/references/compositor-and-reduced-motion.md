# GPU Compositor Performance and Reduced Motion

Actionable guidance synthesized from Google Chrome Web.dev Animations guidance.

## Core Rules

1. **Animate Compositor-Only Properties**: Stick strictly to `transform` (translate, scale, rotate) and `opacity` (and GPU-composited clip/filter where verified smooth). Avoid animating layout-triggering properties (`width`, `height`, `top`, `left`, `margin`, `padding`) that force reflow and drop frames below 60/120fps.
2. **Use `will-change` Sparingly**: Do not apply `will-change` globally across dozens of elements; promote layers only when profiling confirms paint/composite bottlenecks, and release promotion once idle.
3. **Honor `prefers-reduced-motion` Unconditionally**: Always detect OS reduced-motion preferences (`@media (prefers-reduced-motion: reduce)` on Web, `UIAccessibility.isReduceMotionEnabled` on iOS, OS animation scale on Android/Windows/macOS). Replace large spatial slides, zooms, and parallax with instant state switches or brief subtle opacity crossfades.
4. **Prevent Cumulative Layout Shift (CLS)**: Reserve final dimensions or use transform-based reveals so animating elements never push sibling text or buttons unexpectedly.
5. **Keep Off-Screen and Idle Animations Paused**: Never run infinite decorative animations on background tabs, off-screen elements, or idle desktop surfaces that drain battery and CPU.
