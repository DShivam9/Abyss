<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Hover Shelf

> Full-screen vertical hover shelf with concave 4-corner portrait reveal · Category: Gallery · Interaction: Hover, Click · Added Jul 14, 2026 · Updated Dec 15, 2026

Full-viewport vertical hover shelf where sweeping across bold titles glides strips apart to reveal a sculpted 4-corner portrait cutout with zero layout reflow.

## At a Glance

| Property          | Value                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------- |
| Category          | Gallery                                                                                  |
| Interaction Type  | Hover, Click                                                                             |
| Layout Size       | Fits inside its container                                                                |
| Touch Support     | Tap any spine to expand its concave-cut plaque. Converts to a vertical list below 620px. |
| Reduced Motion    | Snaps active slot width and plaque image scale cleanly without travel.                   |
| Page Weight       | Light (9.2 KB gzip)                                                                      |
| External Packages | None (React only)                                                                        |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/hover-shelf.json
```

No extra packages needed.

## Quick Usage

```tsx
import { HoverShelf } from "@/components/hover-shelf";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <HoverShelf />
    </section>
  );
}
```

## When to Use

**Good for:**

- Full-viewport creative portfolios and exhibition archives showcasing 6 to 15 signature works
- Editorial lookbooks pairing oversized vertical spine titles with sculpted concave-corner plates
- Interactive hero shelves requiring silky, unhurried hover sweeps and clean mobile fallback

**Not ideal for:**

- Catalogs with more than 15 items in one horizontal shelf
- Layouts requiring multi-paragraph descriptions inside each expanded slot

## Settings (Props)

| Setting              | Required | Default | Options                   | What it does                                                                    |
| -------------------- | -------- | ------- | ------------------------- | ------------------------------------------------------------------------------- |
| `items`              | No       | —       | `HoverShelfItem[]`        | Curated editorial plates rendered along the full-screen shelf.                  |
| `defaultActiveIndex` | No       | `0`     | `number`                  | Initial active strip index on mount.                                            |
| `imageWidth`         | No       | `380`   | 240px to 560px            | Target portrait width in pixels for the open image frame (240 to 560).          |
| `cornerCut`          | No       | `28`    | 0px to 48px               | Concave 4-corner scoop radius in pixels (0 for sharp rectangle, up to 48).      |
| `parallax`           | No       | `8`     | 0px to 18px               | Subtle ambient pointer parallax travel in pixels on the active image (0 to 18). |
| `speed`              | No       | `0.94`  | `number`                  | Base glide duration in seconds when sweeping across strips.                     |
| `onSelect`           | No       | —       | `(index: number) => void` | Callback fired whenever the active strip changes.                               |
| `className`          | No       | `""`    | `string`                  | Extra CSS class applied to the outer container.                                 |
| `style`              | No       | —       | `CSSProperties`           | Inline styles applied to the outer container.                                   |

## Good to Know

- Uses four radial-gradient corner masks so every concave scoop stays a crisp circular arc at any aspect ratio.
- Driven by a dormant frame-rate-independent exponential decay loop so rapid hover sweeps stay silky with zero tween restarts or collisions.
- Fills 100% of the container width cleanly with zero right-side dead void and zero external animation dependencies.

## Speed & Accessibility

| Check            | Details                                                                           |
| ---------------- | --------------------------------------------------------------------------------- |
| Page weight      | Light (9.2 KB gzip)                                                               |
| Off-screen pause | Yes, pauses automatically when scrolled away                                      |
| Phone load       | Light                                                                             |
| Reduced motion   | Snaps active slot width and plaque image scale cleanly without travel.            |
| Keyboard         | Focus any spine with Tab, activate with Enter or Space, and step with Arrow keys. |
| Screen reader    | Each spine exposes aria-expanded state while inactive plaques stay aria-hidden.   |

## How It Works

- A ResizeObserver measures the shelf once to lock each stacked slot to a shared fixed width and static concave scoop radius.
- A dormant rAF loop glides slots strictly on GPU translate3d with unified exponential decay while fading inactive plaques via compositor opacity and hiding settled off-plates.

## Changelog

- **Dec 15, 2026:** Rebuilt as Hover Shelf: GPU-composited vertical hover shelf with 4-corner concave portrait cutout, 3-beat page-load choreography, and Plate Width, Corner Scoop, and Shelf Side controls.
- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
