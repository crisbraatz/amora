# Amora

[Download PDF](guide-en-us.pdf)

Brand guide · Blackberry

**A developer's best friend.**

## Positioning

Amora helps people building software with AI choose a technical foundation and keep their project history when switching assistants. A short interview guides the choice of technologies and official skills, bringing security into the first decisions. Sessions and checkpoints capture decisions, open questions and the next step.

First-time builders need to understand the consequences of a choice. Experienced developers may want to check the technical rationale. Lead with the decision and make the details available on demand.

## Personality

Amora takes her name from a dachshund. The idea of a developer’s best friend comes through in three habits.

- **Attentive.** Recall the last decision before asking another question. Use answers already recorded in the project.
- **Careful.** Explain risk in plain language and distinguish recommendations from completed checks.
- **Supportive.** Offer a concrete next step, even when someone needs to switch assistants. Stay calm and skip jokes when something goes wrong.

## Tagline and voice

Capitalize Amora. Use the full tagline in the language of the material, including the final period. Keep the straight apostrophe in English. Reserve the tagline for introductions and welcome screens. In routine messages, focus on the task. Address the reader directly and ask one question at a time.

### One decision, two levels of detail

- **First explanation.** “Who can invite people to the project? If any member can send invitations, more people can gain access without an administrator’s review.”
- **Technical detail.** “Record which roles can send invitations and where the server checks that permission in the architecture decision record.”

### During a session

- **Getting started.** “What should the first person who opens the app be able to do?”
- **Resuming.** “You chose email sign-in. Sending the link has been tested. Next, check what happens when the link expires.”
- **Error.** “I couldn’t save the checkpoint. Check that you can write to the folder and try again.”
- **Scope of a check.** Replace “Your app is secure” with a specific result. For example, “The server rejected an invitation sent by a visitor. We still need to test member access.”

Treat these messages as examples. Only describe a save or test as complete when the result is confirmed.

## Logo

The horizontal lockup pairs the full-color front-facing icon with the Newsreader wordmark at weight 650 and optical size 46. Use the exported artwork. The suffix light means a light background and dark means a dark background. Use the mascot to illustrate a situation and the icon to identify the product.

Recommended starting points for testing

- Leave at least half the height of the capital A on each side, measured from the visible edges including the ears. The clearance lines are guides only.
- Keep the original proportions and a horizontal baseline. Avoid squashing or tilting the logo. Use ivory lettering on dark backgrounds.
- Use the horizontal lockup at 180 px or wider. Use the face alone in tighter spaces. The navigation example uses a 60 × 44 px box.
- Tests at 16 and 24 px show some loss of texture. Use the supplied favicons for tabs. Choose 48 px or more when coat details matter.
- Place the mark on a solid brand color. Keep the coat colors intact.
- Use the vertical lockup in narrow spaces when the name is still legible.

## Approved colors

| Role | Light | Dark |
|---|---|---|
| Background | Ivory #FFF7ED | Aubergine #35142F |
| Text and wordmark | Aubergine #35142F | Ivory #FFF7ED |
| Accent | Raspberry #AD1757 | Pink #FF89AF |

Text contrast against the background is 15.30:1 in sRGB. Accent contrast is 6.51:1 on ivory and 7.31:1 on aubergine. Use ivory text on raspberry buttons and aubergine text on pink buttons. Pair status colors with text or a symbol. Transparent assets reveal the background behind them.

## The mascot

Use the six approved illustrations as references. Amora is a dapple dachshund with a long body, low chest and short legs. Keep her large floppy ears, long muzzle, brown eyes and caramel markings above the eyes, around the muzzle and on the paws. Irregular gray and black patches follow the shape of her body.

Change her expression through her gaze, head tilt and posture. Preserve the softly lit illustration style and transparent edges. For a new pose, compare the face with seated Amora and body proportions with walking Amora. Check visible markings and paw anatomy.

Use one pose per situation. Leave room in the direction of her gaze or movement. Sleeping Amora can accompany a short pause message. When something fails, explain how to recover first. Keep the symbol as the product identifier.

## Interface colors

CSS and JSON tokens use the same roles in both themes. Choose the theme by the destination surface and preserve the original coat colors.

- `surface` uses the theme background. Both `wordmark` and `text-secondary` use the foreground. Distinguish captions through size and weight.
- `on-accent` is the text color on a solid accent fill. Use `focus` on the theme background. Leave a gap of background color between a focus ring and a button of the same color.
- `border` matches the subtle dividers in the guide. Reserve it for decorative separation. Use sufficient contrast for focus and essential boundaries.

## Product typography

| Role | Family and fallbacks | Weight | Size / line height |
|---|---|---|---|
| Display | Newsreader, Georgia, serif | 600 | 32–60 px / 1.08 |
| Section heading | Newsreader, Georgia, serif | 600 | 29 px / 1.15 |
| Documentation | Manrope, system-ui, sans-serif | 400 | 17 px / 1.6 |
| Interface | Manrope, system-ui, sans-serif | 500 | 15 px / 1.5 |
| Buttons and labels | Manrope, system-ui, sans-serif | 700 | 14 px / 1.4 |
| Code samples | JetBrains Mono, ui-monospace, monospace | 500 | 14 px / 1.5 |

Set editorial heading tracking to −0.035 em and use normal tracking for body copy. Aim for 55–75 characters per line in documentation. The HTML guide includes the three fonts and their licenses.


## Assets and applications

### Horizontal and vertical lockups

- [`logo/logo-horizontal-front-dark.png`](../logo/logo-horizontal-front-dark.png) — Dark background
- [`logo/logo-horizontal-front-dark.svg`](../logo/logo-horizontal-front-dark.svg) — Dark background
- [`logo/logo-horizontal-front-light.png`](../logo/logo-horizontal-front-light.png) — Light background
- [`logo/logo-horizontal-front-light.svg`](../logo/logo-horizontal-front-light.svg) — Light background
- [`logo/logo-vertical-front-dark.png`](../logo/logo-vertical-front-dark.png) — Dark background
- [`logo/logo-vertical-front-dark.svg`](../logo/logo-vertical-front-dark.svg) — Dark background
- [`logo/logo-vertical-front-light.png`](../logo/logo-vertical-front-light.png) — Light background
- [`logo/logo-vertical-front-light.svg`](../logo/logo-vertical-front-light.svg) — Light background

### Wordmark

- [`wordmark/wordmark-newsreader-650-dark.png`](../wordmark/wordmark-newsreader-650-dark.png) — Dark background
- [`wordmark/wordmark-newsreader-650-dark.svg`](../wordmark/wordmark-newsreader-650-dark.svg) — Dark background
- [`wordmark/wordmark-newsreader-650-light.png`](../wordmark/wordmark-newsreader-650-light.png) — Light background
- [`wordmark/wordmark-newsreader-650-light.svg`](../wordmark/wordmark-newsreader-650-light.svg) — Light background

### Icon

- [`icon/icon-front.png`](../icon/icon-front.png) — Both themes
- [`icon/icon-front.svg`](../icon/icon-front.svg) — Both themes

### Mascots

- [`mascot/mascot-curious.png`](../mascot/mascot-curious.png) — Both themes · Question
- [`mascot/mascot-happy.png`](../mascot/mascot-happy.png) — Both themes · Success
- [`mascot/mascot-seated.png`](../mascot/mascot-seated.png) — Both themes · Welcome
- [`mascot/mascot-sleeping.png`](../mascot/mascot-sleeping.png) — Both themes · Paused
- [`mascot/mascot-sniffing.png`](../mascot/mascot-sniffing.png) — Both themes · Analysis
- [`mascot/mascot-walking.png`](../mascot/mascot-walking.png) — Both themes · In progress

### Color tokens

- [`tokens/blackberry.css`](../tokens/blackberry.css) — Both themes
- [`tokens/blackberry.json`](../tokens/blackberry.json) — Both themes

### Social media

- [`social/avatar.png`](../social/avatar.png) — Both themes · Profile
- [`social/opengraph.png`](../social/opengraph.png) — Both themes · Open Graph

### README banners

- [`readme/banner-readme-en-us-dark.png`](../readme/banner-readme-en-us-dark.png) — Dark background
- [`readme/banner-readme-en-us-light.png`](../readme/banner-readme-en-us-light.png) — Light background

### Fonts and licenses

- [`typography/newsreader.woff2`](../typography/newsreader.woff2)
- [`typography/newsreader-OFL.txt`](../typography/newsreader-OFL.txt)
- [`typography/manrope.woff2`](../typography/manrope.woff2)
- [`typography/manrope-OFL.txt`](../typography/manrope-OFL.txt)
- [`typography/jetbrains-mono.woff2`](../typography/jetbrains-mono.woff2)
- [`typography/jetbrains-mono-OFL.txt`](../typography/jetbrains-mono-OFL.txt)

### Favicons and app icons

- [`favicon/app-icon-maskable-192x192.png`](../favicon/app-icon-maskable-192x192.png) — Maskable app icon
- [`favicon/app-icon-maskable-512x512.png`](../favicon/app-icon-maskable-512x512.png) — Maskable app icon

- [`favicon/app-icon-192x192.png`](../favicon/app-icon-192x192.png) — Both themes
- [`favicon/app-icon-512x512.png`](../favicon/app-icon-512x512.png) — Both themes
- [`favicon/apple-touch-icon.png`](../favicon/apple-touch-icon.png) — Both themes
- [`favicon/favicon-128x128.png`](../favicon/favicon-128x128.png) — Both themes
- [`favicon/favicon-16x16.png`](../favicon/favicon-16x16.png) — Both themes
- [`favicon/favicon-24x24.png`](../favicon/favicon-24x24.png) — Both themes
- [`favicon/favicon-32x32.png`](../favicon/favicon-32x32.png) — Both themes
- [`favicon/favicon-48x48.png`](../favicon/favicon-48x48.png) — Both themes
- [`favicon/favicon-64x64.png`](../favicon/favicon-64x64.png) — Both themes
- [`favicon/favicon-96x96.png`](../favicon/favicon-96x96.png) — Both themes
- [`favicon/favicon.svg`](../favicon/favicon.svg) — Both themes
- [`favicon/favicon.ico`](../favicon/favicon.ico) — Both themes

Keep both ears visible in a circular avatar. Open Graph alt text — “Amora, a dapple dachshund, follows a dotted trail beneath the product name.”
