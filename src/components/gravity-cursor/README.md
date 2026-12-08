<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Gravity Cursor

> Click-and-drag cursor spawner with floor bounce physics · Category: Interaction · Interaction: Click, Drag, Cursor · Added Jul 29, 2026 · Updated Nov 29, 2026

Clicking or holding and dragging drops image cards from your pointer. Each card falls with gravity, bounces elastically off the bottom edge, and fades away cleanly, or floats freely in zero-gravity mode.

## At a Glance

| Property          | Value                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------- |
| Category          | Interaction                                                                           |
| Interaction Type  | Click, Drag, Cursor                                                                   |
| Layout Size       | Full-page overlay                                                                     |
| Touch Support     | Tap or drag on touch screens to pull nearby stickers; hover-only cursor stays hidden. |
| Reduced Motion    | Disables gravity spawns when reduced motion is enabled.                               |
| Page Weight       | Light (6.1 KB gzip)                                                                   |
| External Packages | None (React only)                                                                     |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/gravity-cursor.json
```

No extra packages needed.

## Quick Usage

```tsx
import { GravityCursor } from "@/components/gravity-cursor";

export default function Example() {
  return <GravityCursor />;
}
```

## When to Use

**Good for:**

- Portfolio heroes and contact sections with playful sticker drops
- Product launch pages letting visitors toss visual cards across the stage
- Interactive brand playgrounds with zero external library overhead

**Not ideal for:**

- Forms or dense UI panels where click-dragging selects text or buttons
- Static editorial articles where falling images cover reading copy

## Settings (Props)

| Setting           | Required | Default       | Options                 | What it does                                                                  |
| ----------------- | -------- | ------------- | ----------------------- | ----------------------------------------------------------------------------- |
| `className`       | No       | `""`          | `string`                | Extra CSS class applied to the outer container.                               |
| `style`           | No       | `{}`          | `CSSProperties`         | Inline styles applied to the outer container.                                 |
| `gravity`         | No       | `0.28`        | 0.1 to 1.5              | Downward gravity acceleration per frame in normal mode.                       |
| `bounceDamping`   | No       | `0.62`        | `number`                | Floor bounce elasticity from 0.1 to 0.95.                                     |
| `imageSize`       | No       | `220`         | 120px to 520px          | Width in pixels of each spawned image card.                                   |
| `gravityMode`     | No       | `"normal"`    | normal, zero-gravity    | Switch between downward floor-bounce gravity and floating zero-gravity drift. |
| `interactionMode` | No       | `"hold-drag"` | hold-drag, cursor-trail | Spawn cards by clicking and dragging or automatically on cursor movement.     |
| `images`          | No       | —             | `string[]`              | Custom image URLs dropped by the cursor instead of the built-in cards.        |

## Good to Know

- Switch between hold-and-drag spawning and passive hover trails via interactionMode.
- Caps active items at 7 pooled cards so the screen never gets cluttered.
- Zero external dependencies; the physics loop wakes on spawn and sleeps automatically at rest.

## Speed & Accessibility

| Check            | Details                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| Page weight      | Light (6.1 KB gzip)                                                     |
| Off-screen pause | Yes, pauses automatically when scrolled away                            |
| Phone load       | Light                                                                   |
| Reduced motion   | Disables gravity spawns when reduced motion is enabled.                 |
| Keyboard         | Decorative cursor layer; does not intercept Tab or keyboard navigation. |
| Screen reader    | Decorative cursor physics layer ignored by assistive technology.        |

## How It Works

- A fixed 7-slot DOM pool tracks each card's position, velocity, and spin.
- Clicking or dragging spawns the next card with cursor momentum; a wake/sleep requestAnimationFrame loop integrates gravity, floor bounce damping, and fade-out via translate3d without allocating new DOM nodes.

## Changelog

- **Nov 29, 2026:** Wake/sleep physics loop, visibilitychange, ResizeObserver, wire gravity prop.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
