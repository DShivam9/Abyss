<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Cascade Gallery

> 3D diagonal card rack with click-to-expand view · Category: 3D · Interaction: Scroll, Hover, Click · Added Aug 26, 2026 · Updated Nov 29, 2026

Streams image cards along an angled 3D rail. Scrolling tilts the stack like dominoes, hovering pulls a card upward like an index tab, and clicking brings it forward to inspect.

## At a Glance

| Property          | Value                                                                           |
| ----------------- | ------------------------------------------------------------------------------- |
| Category          | 3D                                                                              |
| Interaction Type  | Scroll, Hover, Click                                                            |
| Layout Size       | Fills screen (100vh)                                                            |
| Touch Support     | Swipe vertically to move the 3D card rack and tap any card to bring it forward. |
| Reduced Motion    | Stops automatic rack drift and snaps hero transitions.                          |
| Page Weight       | Heavy (9.5 KB gzip + three)                                                     |
| External Packages | `three` (^0.168.0), `gsap` (^3.12.5)                                            |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/cascade-gallery.json
```

| Package | Version    | Why it is needed                                                          |
| ------- | ---------- | ------------------------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the 3D WebGL card rack, lighting shaders, and pointer raycasting. |
| `gsap`  | `^3.12.5`  | Animates the staged lift and center zoom when a card is clicked.          |

## Quick Usage

```tsx
import { CascadeGallery } from "@/components/cascade-gallery";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <CascadeGallery />
    </section>
  );
}
```

## When to Use

**Good for:**

- Product archives and industrial design showcases
- Studio portfolios with many project stills to scan
- Photo series where visitors click into a single frame

**Not ideal for:**

- Text-heavy case studies or long reading layouts
- Compact sidebars or narrow multi-column grids

## Settings (Props)

| Setting               | Required | Default          | Options          | What it does                                                  |
| --------------------- | -------- | ---------------- | ---------------- | ------------------------------------------------------------- |
| `images`              | No       | `DEFAULT_IMAGES` | `string[]`       | Image URLs displayed on the 3D rack cards.                    |
| `ambientDriftSpeed`   | No       | `0.016`          | 0 to 0.05        | Idle forward cruising speed along the diagonal rack.          |
| `scrollSensitivity`   | No       | `0.0065`         | 0.002x to 0.015x | Multiplier for mouse wheel scrolling speed.                   |
| `stepDist`            | No       | `0.22`           | 0.2 to 0.28      | Spacing between neighboring cards along the rack.             |
| `hoverLiftMultiplier` | No       | `1.75`           | 0.8 to 3         | How far a card lifts upward when hovered.                     |
| `dominoLean`          | No       | `1.0`            | 0.5 to 2.5       | How strongly cards tilt forward during fast scrolling.        |
| `dpr`                 | No       | `2`              | `number`         | Maximum device pixel ratio for the WebGL canvas, capped at 2. |
| `className`           | No       | `""`             | `string`         | Extra CSS class applied to the outer container.               |
| `style`               | No       | —                | `CSSProperties`  | Inline styles applied to the outer container.                 |

## Good to Know

- Give the wrapper an explicit height such as h-screen so the WebGL canvas fills it.
- Scroll events over the canvas move the rack instead of scrolling the page.
- Clicking a card opens it in the center; click again or press Escape to close.

## Speed & Accessibility

| Check            | Details                                                                          |
| ---------------- | -------------------------------------------------------------------------------- |
| Page weight      | Heavy (9.5 KB gzip + three)                                                      |
| Off-screen pause | Yes, pauses automatically when scrolled away                                     |
| Phone load       | Medium                                                                           |
| Reduced motion   | Stops automatic rack drift and snaps hero transitions.                           |
| Keyboard         | Press Escape to close an expanded card.                                          |
| Screen reader    | Canvas gallery with an overlay heading and close button when a card is expanded. |

## How It Works

- Three.js draws 120 plane meshes along a diagonal 3D path using modulo wrapping so the loop never ends.
- Pointer raycasting detects hovered cards to lift them upward, while a GSAP timeline pulls the clicked card forward and spreads neighboring cards apart.
- An IntersectionObserver and visibilitychange listener pause rendering when hidden.

## Changelog

- **Nov 29, 2026:** Extract webgl hook, visibilitychange, container HUD, ResizeObserver, loseContext.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
