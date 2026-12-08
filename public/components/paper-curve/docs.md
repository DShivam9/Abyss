<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Paper Curve

> Curved WebGL scroll feed for photos and videos · Category: Scroll · Interaction: Scroll · Added Sep 30, 2026 · Updated Nov 29, 2026

Photos and videos roll up from the bottom, flatten across the screen, and curl away at the top like paper on a press. Adjacent items glide past each other with smooth depth as you scroll.

## At a Glance

| Property          | Value                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| Category          | Scroll                                                                       |
| Interaction Type  | Scroll                                                                       |
| Layout Size       | Fits inside its container                                                    |
| Touch Support     | Swipe vertically to drive the curved 3D paper gallery along its scroll path. |
| Reduced Motion    | Flattens the curved shader warp and turns off smooth wheel inertia.          |
| Page Weight       | Heavy (10.3 KB gzip + three)                                                 |
| External Packages | `three` (^0.168.0), `lenis` (^1.1.13)                                        |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/paper-curve.json
```

| Package | Version    | Why it is needed                                                              |
| ------- | ---------- | ----------------------------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the media planes and the curved paper post-processing shader.         |
| `lenis` | `^1.1.13`  | Provides smooth scroll inertia and velocity values that drive the curve bend. |

## Quick Usage

```tsx
import { PaperCurve } from "@/components/paper-curve";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <PaperCurve />
    </section>
  );
}
```

## When to Use

**Good for:**

- Mixed-aspect photo and video portfolios without rigid grids
- Editorial stories with large visual spreads
- Product showcases combining stills and short looping clips

**Not ideal for:**

- Interactive HTML forms or clickable UI cards inside the stream
- Pages that cannot spare a WebGL post-processing pass

## Settings (Props)

| Setting         | Required | Default           | Options         | What it does                                                     |
| --------------- | -------- | ----------------- | --------------- | ---------------------------------------------------------------- |
| `title`         | No       | `"PAPER CURVE"`   | `string`        | Main heading shown at the top of the feed.                       |
| `subtitle`      | No       | —                 | `string`        | Supporting line shown under the main heading.                    |
| `tag`           | No       | —                 | `string`        | Small label shown above the heading.                             |
| `scrollCue`     | No       | —                 | `string`        | Prompt text indicating visitors can scroll.                      |
| `spreads`       | No       | `DEFAULT_SPREADS` | `SpreadGroup[]` | Ordered image and video spreads rendered along the scroll track. |
| `dpr`           | No       | `1.5`             | `number`        | Maximum device pixel ratio for the WebGL canvas, capped at 1.5.  |
| `className`     | No       | `""`              | `string`        | Extra CSS class applied to the outer container.                  |
| `style`         | No       | —                 | `CSSProperties` | Inline styles applied to the outer container.                    |
| `curvature`     | No       | `0.65`            | 0 to 1.2        | Base strength of the curved paper warp across the viewport.      |
| `momentumFlex`  | No       | `0.12`            | 0 to 0.3        | Extra bend added while scrolling quickly.                        |
| `depthParallax` | No       | `0.5`             | 0 to 1          | Depth offset speed between adjacent media items.                 |
| `exitCurl`      | No       | `0.35`            | 0 to 0.8        | Curl strength as media leaves the top edge of the screen.        |

## Good to Know

- Renders inside its own scrollable container, so give the wrapper a defined height such as h-screen.
- Keeps every image and video at its natural aspect ratio without cropping or stretching.
- Automatically pauses video textures when they scroll out of view to save memory and battery.

## Speed & Accessibility

| Check            | Details                                                                        |
| ---------------- | ------------------------------------------------------------------------------ |
| Page weight      | Heavy (10.3 KB gzip + three)                                                   |
| Off-screen pause | Yes, pauses automatically when scrolled away                                   |
| Phone load       | Medium                                                                         |
| Reduced motion   | Flattens the curved shader warp and turns off smooth wheel inertia.            |
| Keyboard         | Standard page scrolling with Page Up, Page Down, and Arrow keys.               |
| Screen reader    | Decorative WebGL image gallery; place descriptive captions or headings nearby. |

## How It Works

- DOM layout blocks define where each photo or video sits in the scroll flow, and Three.js mirrors their exact pixel bounds onto WebGL planes.
- The scene renders into an off-screen texture, then a post-processing fragment shader bends the frame based on vertical position and Lenis scroll speed.

## Changelog

- **Nov 29, 2026:** Extract webgl hook, scoped canvas, visibilitychange, loseContext, reduced motion.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
