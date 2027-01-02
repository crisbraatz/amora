# Tailwind CSS v4 Dark Mode Variants

Configure manual dark-mode toggling (with `localStorage` persistence and `prefers-color-scheme` fallback) using `@custom-variant dark` in Tailwind CSS v4.

## Custom Variant Declaration

Declare the custom variant in `src/styles/global.css`:

```css
@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));
```

## Theme Initialization Rules

- Apply `data-theme="dark"` or `data-theme="light"` (and optional `.dark` class) synchronously in `<head>` before first paint to prevent theme flash (FOUC).
- Set `color-scheme: light dark` on `:root` so native scrollbars and form controls match the active theme.
- Store the user's explicit selection (`light` | `dark`) in `localStorage`, falling back to `window.matchMedia('(prefers-color-scheme: dark)')` when unset.
- Maintain WCAG AA contrast across both light and dark brand token pairs.
