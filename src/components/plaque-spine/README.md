<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Plaque Spine

> Full-screen vertical-spine accordion with concave 4-corner plaque cutout and silky hover glide · Category: Gallery · Interaction: Hover, Click · Added Jul 14, 2026 · Updated Dec 14, 2026

Full-viewport editorial spine shelf where hovering glides bold vertical titles apart to reveal an inset photograph sculpted with four concave circular corner scoops.

## At a Glance

| Property          | Value                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------- |
| Category          | Gallery                                                                                  |
| Interaction Type  | Hover, Click                                                                             |
| Layout Size       | Fits inside its container                                                                |
| Touch Support     | Tap any spine to expand its concave-cut plaque. Converts to a vertical list below 620px. |
| Reduced Motion    | Snaps active slot width and plaque image scale cleanly without travel.                   |
| Page Weight       | Light (6.4 KB gzip)                                                                      |
| External Packages | None (React only)                                                                        |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/plaque-spine.json
```

No extra packages needed.

## Quick Usage

```tsx
import { PlaqueSpine } from "@/components/plaque-spine";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <PlaqueSpine />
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

| Setting              | Required | Default | Options                   | What it does                                                         |
| -------------------- | -------- | ------- | ------------------------- | -------------------------------------------------------------------- |
| `items`              | No       | —       | `PlaqueSpineItem[]`       | Curated editorial plates rendered along the full-screen spine shelf. |
| `defaultActiveIndex` | No       | `0`     | `number`                  | Initial active spine index on mount.                                 |
| `panelCount`         | No       | `15`    | 6 to 15                   | Number of vertical spines across the full viewport (6 to 15).        |
| `speed`              | No       | `0.94`  | 0.45s to 1.6s             | Base glide duration in seconds when sweeping across spines.          |
| `onSelect`           | No       | —       | `(index: number) => void` | Callback fired whenever the active spine changes.                    |
| `className`          | No       | `""`    | `string`                  | Extra CSS class applied to the outer container.                      |
| `style`              | No       | —       | `CSSProperties`           | Inline styles applied to the outer container.                        |

## Good to Know

- Uses four radial-gradient corner masks so every concave scoop stays a crisp circular arc at any aspect ratio.
- Driven by a dormant frame-rate-independent exponential decay loop so rapid hover sweeps stay silky with zero tween restarts or collisions.
- Fills 100% of the container width cleanly with zero right-side dead void and zero external animation dependencies.

## Speed & Accessibility

| Check            | Details                                                                           |
| ---------------- | --------------------------------------------------------------------------------- |
| Page weight      | Light (6.4 KB gzip)                                                               |
| Off-screen pause | Yes, pauses automatically when scrolled away                                      |
| Phone load       | Light                                                                             |
| Reduced motion   | Snaps active slot width and plaque image scale cleanly without travel.            |
| Keyboard         | Focus any spine with Tab, activate with Enter or Space, and step with Arrow keys. |
| Screen reader    | Each spine exposes aria-expanded state while inactive plaques stay aria-hidden.   |

## How It Works

- A ResizeObserver measures the shelf once to lock each stacked slot to a shared fixed width and static concave scoop radius.
- A dormant rAF loop glides slots strictly on GPU translate3d with unified exponential decay while fading inactive plaques via compositor opacity and hiding settled off-plates.

## Changelog

- **Dec 14, 2026:** Rebuilt as Plaque Spine: full-screen vertical-spine shelf with concave 4-corner circular scoop cutout, silky power3.out hover glide, and clean vertical mobile layout.
- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
