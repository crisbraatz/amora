# Native Mobile Interface Craft (iOS & Android)

Actionable guidance synthesized from Apple Human Interface Guidelines (iOS) and Android Mobile UI Design Foundations.

## Core Rules

1. **Respect Native Platform Conventions First**: Design for genuine native feel rather than shrunk desktop web layouts. Honor platform navigation idioms (iOS tab bars, swipe-back edge gestures, sheets; Android bottom navigation bars, predictive back, navigation rails on large screens).
2. **Design for Thumb Ergonomics and Touch Targets**: Keep primary interactive controls within comfortable thumb reach and enforce minimum touch target sizes (`>= 44x44pt` on iOS, `>= 48x48dp` on Android) with adequate spacing to avoid mis-taps.
3. **Honor Safe Areas, Insets, and Dynamic System Chrome**: Account for status bars, notches/Dynamic Island, home indicators, gesture bars, and on-screen keyboards so interactive controls are never clipped or obscured.
4. **Support Dynamic Type and Adaptive Form Factors**: Scale typography with OS text-size preferences without truncating critical labels; adapt cleanly across compact phones, foldables, and tablets using responsive panes instead of stretched single-column layouts.
5. **Provide Complete Mobile States & Immediate Feedback**: Implement crisp loading skeletons, meaningful empty states, offline/retry banners, optimistic or immediate touch feedback, and non-blocking inline validation.
6. **Eliminate Generic Template Aesthetics**: Establish clear visual hierarchy through purposeful spacing, restrained color accents aligned to brand tokens, intentional typography scale, and uncluttered information density.
