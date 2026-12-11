<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Twin Wave

> Two curved name columns flanking a live center photo · Category: Scroll · Interaction: Scroll, Click, Hover · Added Jul 16, 2026 · Updated Nov 27, 2026

Two counter-scrolling columns of names glide along a smooth wave around a centered photo. Scrolling, hovering, or clicking any name snaps it to center and updates the photo immediately.

## At a Glance

| Property          | Value                                                                           |
| ----------------- | ------------------------------------------------------------------------------- |
| Category          | Scroll                                                                          |
| Interaction Type  | Scroll, Click, Hover                                                            |
| Layout Size       | Fits inside its container                                                       |
| Touch Support     | Swipe vertically to scroll the mirrored wave columns and tap any title to jump. |
| Reduced Motion    | Skips the opening spin and settles scroll jumps quickly.                        |
| Page Weight       | Medium (9.1 KB gzip)                                                            |
| External Packages | `framer-motion` (^11.0.0)                                                       |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/dual-wave.json
```

| Package         | Version   | Why it is needed                                                               |
| --------------- | --------- | ------------------------------------------------------------------------------ |
| `framer-motion` | `^11.0.0` | Crossfades and animates the active center photo when the focused item changes. |

## Quick Usage

```tsx
import { DualWave } from "@/components/dual-wave";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <DualWave />
    </section>
  );
}
```

## When to Use

**Good for:**

- Team rosters and studio directories with instant portrait previews
- Film credits or festival lineups pairing names with photography
- Editorial project indexes where visitors scrub or click to preview

**Not ideal for:**

- Long multi-sentence descriptions that do not fit on a single short line
- Very narrow mobile widgets where three columns cannot sit side by side

## Settings (Props)

| Setting          | Required | Default    | Options          | What it does                                                       |
| ---------------- | -------- | ---------- | ---------------- | ------------------------------------------------------------------ |
| `items`          | No       | —          | `DualWaveItem[]` | Directory entries with id, display name, and preview image URL.    |
| `scrollProgress` | No       | `0`        | `number`         | External normalized scroll progress from 0 to 1.                   |
| `isFullscreen`   | No       | `false`    | `boolean`        | Expand layout spacing for fullscreen viewport display.             |
| `fontFamily`     | No       | —          | `string`         | CSS font-family string used for the curved column names.           |
| `amplitude`      | No       | `55`       | 10px to 200px    | Horizontal wave push distance in pixels.                           |
| `spacing`        | No       | `72`       | 35px to 150px    | Vertical gap in pixels between consecutive names.                  |
| `maxBlur`        | No       | `2.5`      | 0px to 10px      | Maximum edge blur in pixels near the top and bottom of the column. |
| `maxRotation`    | No       | `7.0`      | 0° to 30°        | Maximum tilt angle in degrees as names travel along the wave.      |
| `scrollDamping`  | No       | `0.08`     | 0.01 to 0.3      | Smoothing factor controlling how quickly scroll glides to rest.    |
| `wavePattern`    | No       | `"barrel"` | barrel, horizon  | Curve geometry preset for the flanking name columns.               |
| `className`      | No       | `""`       | `string`         | Extra CSS class applied to the outer container.                    |
| `style`          | No       | —          | `CSSProperties`  | Inline styles applied to the outer container.                      |

## Good to Know

- Switch between cylindrical barrel and perspective horizon curves via wavePattern.
- Clicking any name in either column smoothly scrolls it into the center focus line.
- Uses modulo wrapping so the list loops infinitely without duplicating DOM nodes.

## Speed & Accessibility

| Check            | Details                                                                         |
| ---------------- | ------------------------------------------------------------------------------- |
| Page weight      | Medium (9.1 KB gzip)                                                            |
| Off-screen pause | Yes, pauses automatically when scrolled away                                    |
| Phone load       | Light                                                                           |
| Reduced motion   | Skips the opening spin and settles scroll jumps quickly.                        |
| Keyboard         | Standard page scrolling with Page Up, Page Down, and Arrow keys.                |
| Screen reader    | All list items and image labels stay in standard DOM markup for screen readers. |

## How It Works

- Wheel and touch events drive a damped virtual scroll offset shared across two opposing columns.
- A wake/sleep loop computes each item's horizontal curve, tilt, and edge blur from its vertical distance to center, while Framer Motion crossfades the center photo whenever the centered item changes.

## Changelog

- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
