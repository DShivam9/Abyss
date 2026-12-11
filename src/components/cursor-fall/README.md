<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Cursor Fall

> 3D cursor trail spawning tumbling image and shape cards · Category: Interaction · Interaction: Cursor, Scroll · Added Aug 9, 2026 · Updated Nov 29, 2026

Moving your pointer across the screen launches 3D photo and vector cards into depth. Cursor speed sets each card's throw angle and spin before gravity pulls it down into the background.

## At a Glance

| Property          | Value                                                                    |
| ----------------- | ------------------------------------------------------------------------ |
| Category          | Interaction                                                              |
| Interaction Type  | Cursor, Scroll                                                           |
| Layout Size       | Full-page overlay                                                        |
| Touch Support     | Falls back gracefully on touch devices where no hover cursor is present. |
| Reduced Motion    | Disables card spawning and camera sway when reduced motion is enabled.   |
| Page Weight       | Heavy (6.4 KB gzip + three)                                              |
| External Packages | `three` (^0.168.0)                                                       |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/cursor-fall.json
```

| Package | Version    | Why it is needed                                                            |
| ------- | ---------- | --------------------------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the 3D WebGL card pool, perspective camera parallax, and depth fog. |

## Quick Usage

```tsx
import { CursorFall } from "@/components/cursor-fall";

export default function Example() {
  return <CursorFall />;
}
```

## When to Use

**Good for:**

- Creative portfolio heroes where pointer movement scatters project cards
- Studio splash screens showing quick visual snapshots on cursor flick
- Landing pages layering playful 3D media behind minimal typography

**Not ideal for:**

- Dense reading pages where falling visuals distract from copy
- Touch-only mobile pages without a hovering pointer

## Settings (Props)

| Setting          | Required | Default         | Options                  | What it does                                                    |
| ---------------- | -------- | --------------- | ------------------------ | --------------------------------------------------------------- |
| `className`      | No       | `""`            | `string`                 | Extra CSS class applied to the outer container.                 |
| `style`          | No       | —               | `CSSProperties`          | Inline styles applied to the outer container.                   |
| `dpr`            | No       | `2`             | `number`                 | Maximum device pixel ratio for the WebGL canvas, capped at 2.   |
| `images`         | No       | `[]`            | `string[]`               | Photo and SVG URLs textured onto spawned 3D cards.              |
| `spawnDistance`  | No       | `50`            | 15px to 180px            | Minimum pointer travel in pixels before spawning the next card. |
| `spawnInterval`  | No       | `110`           | 30ms to 400ms            | Minimum delay in milliseconds between consecutive card spawns.  |
| `imageSize`      | No       | `2.4`           | 0.5 to 4.5               | World-space scale of each spawned 3D card.                      |
| `lifespan`       | No       | `3.0`           | 1s to 6s                 | Seconds each spawned card stays visible before fading out.      |
| `fallSpeed`      | No       | `2.4`           | 0.5 to 8                 | Downward gravity acceleration pulling cards through the scene.  |
| `cameraParallax` | No       | `2.8`           | 0.5 to 6                 | Strength of subtle 3D camera shift following the pointer.       |
| `spinSpeed`      | No       | `0.8`           | `number`                 | Rotational tumble speed applied to newly spawned cards.         |
| `spawnFilter`    | No       | `"images-only"` | images-only, shapes-only | Filter spawns to only raster photos or only vector SVG shapes.  |

## Good to Know

- Switch between photos and colored vector marks using spawnFilter="images-only" or "shapes-only".
- The animation loop sleeps automatically when no cards are active, keeping idle CPU usage near zero.
- Mouse wheel input subtly shifts camera depth while pointer movement drives subtle orbit parallax.

## Speed & Accessibility

| Check            | Details                                                                |
| ---------------- | ---------------------------------------------------------------------- |
| Page weight      | Heavy (6.4 KB gzip + three)                                            |
| Off-screen pause | Yes, pauses automatically when scrolled away                           |
| Phone load       | Medium                                                                 |
| Reduced motion   | Disables card spawning and camera sway when reduced motion is enabled. |
| Keyboard         | Decorative cursor trail; no keyboard focus traps.                      |
| Screen reader    | Decorative cursor trail marked aria-hidden so screen readers skip it.  |

## How It Works

- Three.js maintains a fixed pool of plane meshes with cached WebP and SVG textures.
- When pointer movement exceeds spawnDistance and spawnInterval, a card launches along the cursor's perpendicular velocity vector with gravity and tumble spin, fading out after its lifespan while the loop sleeps when the pool empties.

## Changelog

- **Nov 29, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
