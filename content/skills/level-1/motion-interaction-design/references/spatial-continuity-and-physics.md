# Spatial Continuity and Motion Physics

Actionable guidance synthesized from the Material 3 Motion System specification.

## Core Rules

1. **Animate with Purpose, Never Decoration**: Every transition must reinforce spatial relationships (where an element came from, where it went), direct attention, or confirm user action. High-frequency productivity controls should feel crisp and instant rather than theatrical.
2. **Prefer Physics-Based Springs and Natural Easing**: Use responsive spring dynamics or asymmetric ease-out/ease-in-out curves (fast response on entry, decisive settle without sluggish tails). Avoid linear easing for spatial movement.
3. **Scale Duration by Distance and Surface Size**:
   - Micro-feedback (press, toggle, checkbox): ~100–150ms.
   - Local overlays (menus, tooltips, popovers): ~150–220ms.
   - Larger layout/page transitions: ~220–350ms. Rarely exceed 400ms for interactive UI.
4. **Preserve Interruptibility**: Users must never be locked out while an animation finishes. Mid-flight reversals or new inputs must redirect smoothly from the current visual state rather than snapping or restarting.
5. **Maintain Shared-Axis Continuity**: Keep related views moving along a coherent directional axis (forward/backward, expand/collapse from trigger origin) so users build an effortless mental model.
