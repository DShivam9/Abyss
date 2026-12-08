<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Counter Reel

> Opposing image columns with edge curl and click view · Category: Scroll · Interaction: Scroll, Cursor, Click · Added Jul 14, 2026 · Updated Nov 29, 2026

Two image columns glide in opposite directions at different speeds. Prints curl into depth at the top and bottom edges, nudge away from your cursor, and expand to a half-screen view when clicked.

## At a Glance

| Property          | Value                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| Category          | Scroll                                                                               |
| Interaction Type  | Scroll, Cursor, Click                                                                |
| Layout Size       | Fits inside its container                                                            |
| Touch Support     | Swipe vertically to advance items and tap thumbnails or navigation controls to jump. |
| Reduced Motion    | Pauses idle drift and simplifies the click-to-expand transition.                     |
| Page Weight       | Light (14.5 KB gzip)                                                                 |
| External Packages | None (React only)                                                                    |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/counter-reel.json
```

No extra packages needed.

## Quick Usage

```tsx
import { CounterReel } from "@/components/counter-reel";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <CounterReel />
    </section>
  );
}
```

## When to Use

**Good for:**

- Poster and print archives with two contrasting streams
- Portfolio galleries where visitors open any piece full-height
- Visual case studies pairing two sets of work side by side

**Not ideal for:**

- Data tables or card grids that require reading order
- Tiny embeds where half-screen print inspection feels cramped

## Settings (Props)

| Setting             | Required | Default | Options             | What it does                                                     |
| ------------------- | -------- | ------- | ------------------- | ---------------------------------------------------------------- |
| `className`         | No       | `""`    | `string`            | Extra CSS class applied to the outer stage.                      |
| `style`             | No       | —       | `CSSProperties`     | Inline styles applied to the outer stage.                        |
| `leftImages`        | No       | —       | `CounterReelItem[]` | Images or rich print objects shown in the left column.           |
| `rightImages`       | No       | —       | `CounterReelItem[]` | Images or rich print objects shown in the right column.          |
| `scrollProgress`    | No       | `0`     | `number`            | External normalized scroll progress from 0 to 1.                 |
| `borderRadius`      | No       | `0`     | `number`            | Corner rounding on each print card in pixels.                    |
| `columnGap`         | No       | `16`    | 8px to 40px         | Horizontal gap between the left and right columns in pixels.     |
| `imageGap`          | No       | `20`    | 12px to 40px        | Vertical gap between prints inside each column in pixels.        |
| `parallaxIntensity` | No       | `1`     | 0x to 1.6x          | Strength of inner image parallax shift inside each card.         |
| `rollIntensity`     | No       | `1`     | 0x to 1.5x          | Depth of the 3D curl at the top and bottom edges.                |
| `captureScroll`     | No       | `true`  | `boolean`           | Capture wheel events on the stage to drive the columns directly. |

## Good to Know

- Set captureScroll={false} when placing inside a regular scrolling page and drive motion with scrollProgress.
- Pass objects with title and description in leftImages or rightImages to customize the expanded print copy.
- Zero third-party dependencies; runs on plain React, CSS transforms, and requestAnimationFrame.

## Speed & Accessibility

| Check            | Details                                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| Page weight      | Light (14.5 KB gzip)                                                                 |
| Off-screen pause | Yes, pauses automatically when scrolled away                                         |
| Phone load       | Light                                                                                |
| Reduced motion   | Pauses idle drift and simplifies the click-to-expand transition.                     |
| Keyboard         | Press Escape to close an expanded print view.                                        |
| Screen reader    | Displays item titles, numbers, and descriptions in readable text alongside the reel. |

## How It Works

- A single requestAnimationFrame loop advances both columns in opposite directions using cached card heights so there is no layout thrashing.
- Near the top and bottom edges, each card rotates along X and recedes in Z for a curved roll look.
- Moving the pointer applies spring repulsion, and clicking pauses the loop to open the selected print in a full-height overlay.

## Changelog

- **Nov 29, 2026:** Rename from parallax-column, fix reduced-motion loop and container sizing.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
