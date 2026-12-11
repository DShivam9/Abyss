<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Pillar Gallery

> Rising vertical photo pillars with click-to-expand view · Category: Gallery · Interaction: Hover, Click · Added Jul 14, 2026 · Updated Nov 29, 2026

A row of tall image pillars that lift smoothly when hovered while neighboring panels peek alongside. Clicking any pillar expands it into a full-height spotlight tinted by its mood color.

## At a Glance

| Property          | Value                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- |
| Category          | Gallery                                                                            |
| Interaction Type  | Hover, Click                                                                       |
| Layout Size       | Fits inside its container                                                          |
| Touch Support     | Tap any panel on touch screens to expand it and view its full artwork and caption. |
| Reduced Motion    | Skips the opening stagger and snaps hover and expand states without sliding.       |
| Page Weight       | Medium (5.3 KB gzip)                                                               |
| External Packages | `gsap` (^3.12.5)                                                                   |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/accordion-wall.json
```

| Package | Version   | Why it is needed                                                                |
| ------- | --------- | ------------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Animates pillar height, flex width, sibling peek offsets, and mood color fades. |

## Quick Usage

```tsx
import { AccordionWall } from "@/components/accordion-wall";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <AccordionWall />
    </section>
  );
}
```

## When to Use

**Good for:**

- Design portfolios showcasing 4 to 8 featured projects in one row
- Architecture and interior studios pairing vertical imagery with spotlight views
- Curated photography series with per-image background mood tinting

**Not ideal for:**

- Large catalogs with more than 8 items at once
- Narrow mobile viewports where 8 vertical columns become too thin

## Settings (Props)

| Setting         | Required | Default                               | Options                           | What it does                                                            |
| --------------- | -------- | ------------------------------------- | --------------------------------- | ----------------------------------------------------------------------- |
| `items`         | No       | —                                     | `AccordionWallItem[]`             | Pillar items with title, image URL, and optional background mood color. |
| `watermarkText` | No       | `"Hover to Unveil • Click to Expand"` | `string`                          | Subtle prompt text shown above the row of pillars.                      |
| `panelCount`    | No       | `8`                                   | 4 to 8                            | Number of visible image pillars across the row (4 to 8).                |
| `speed`         | No       | `1.35`                                | 0.5s to 2s                        | Transition duration in seconds for hover lifts and click expansions.    |
| `onExpand`      | No       | —                                     | `(index: number \| null) => void` | Callback fired with the expanded pillar index, or null when closed.     |
| `className`     | No       | `""`                                  | `string`                          | Extra CSS class applied to the outer container.                         |
| `style`         | No       | —                                     | `CSSProperties`                   | Inline styles applied to the outer container.                           |

## Good to Know

- Keep panelCount between 4 and 8 so each vertical pillar stays wide enough to read cleanly.
- Click the expanded pillar again, click outside it, or press Escape to collapse back to the row.
- Pass moodColor on each item to smoothly tint the background while that pillar is active.

## Speed & Accessibility

| Check            | Details                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| Page weight      | Medium (5.3 KB gzip)                                                         |
| Off-screen pause | Yes, pauses automatically when scrolled away                                 |
| Phone load       | Light                                                                        |
| Reduced motion   | Skips the opening stagger and snaps hover and expand states without sliding. |
| Keyboard         | Press Escape to close an expanded pillar.                                    |
| Screen reader    | Each panel renders its title and description inside semantic elements.       |

## How It Works

- Flexbox arranges 4 to 8 vertical pillars inside the stage.
- Hovering triggers GSAP tweens that raise the hovered pillar and gently lift its immediate neighbors; clicking expands the pillar's height and flex share while dimming siblings and fading the stage background to the item's mood color.

## Changelog

- **Nov 29, 2026:** Gsap.context cleanup, reduced motion, container sizing, and speed prop.
- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
