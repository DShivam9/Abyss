<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Dark Mirror Aisle

> 3D flooded video corridor · Category: Scroll · Interaction: Scroll, Hover, Click · Added Sep 3, 2026 · Updated Dec 22, 2026

A flooded 3D screening hall lined with curved video walls over a living obsidian liquid floor. Scroll to glide through the panoramic funnel, sweep or click the dark water to send wakes and luminous ripples across reflections, or click any film to bring it to center stage.

## At a Glance

| Property          | Value                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------ |
| Category          | Scroll                                                                                     |
| Interaction Type  | Scroll, Hover, Click                                                                       |
| Layout Size       | Fills screen (100vh)                                                                       |
| Touch Support     | Scroll with wheel to glide through the corridor; tap any clip to inspect on the water rail |
| Reduced Motion    | Skips buoyant load rise, pauses auto-drift, and calms water motion                         |
| Page Weight       | Heavy (26 KB gzip + three)                                                                 |
| External Packages | `three` (^0.168.0)                                                                         |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/dark-mirror-aisle.json
```

| Package | Version    | Why it is needed                                                                                   |
| ------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the curved video corridor, planar FBO mirror reflections, and GPU shallow-water simulation |

## Quick Usage

```tsx
import { DarkMirrorAisle } from "@/components/dark-mirror-aisle";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <DarkMirrorAisle />
    </section>
  );
}
```

## When to Use

**Good for:**

- Fashion or luxury brand sites streaming campaign reels
- Film studios showcasing trailers and director cuts
- Digital exhibitions featuring looping video installations

## Settings (Props)

| Setting           | Required | Default          | Options         | What it does                                                         |
| ----------------- | -------- | ---------------- | --------------- | -------------------------------------------------------------------- |
| `className`       | No       | `""`             | `string`        | Extra CSS class added to the outer wrapper.                          |
| `style`           | No       | `{}`             | `CSSProperties` | Inline styles added to the outer wrapper.                            |
| `dpr`             | No       | `1.75`           | `number`        | Pixel density cap for canvas rendering (1 to 1.75).                  |
| `videos`          | No       | `DEFAULT_VIDEOS` | `string[]`      | Looping MP4 video URLs displayed along the corridor walls.           |
| `curveFlare`      | No       | `6.2`            | 0 to 10         | How strongly the front corridor walls curve outward around the lens. |
| `scrollSpeed`     | No       | `1.0`            | 0.5x to 2x      | Multiplier for wheel scroll speed through the corridor.              |
| `reflectionSheen` | No       | `0.88`           | 0 to 1          | Reflectivity strength of the dark liquid floor (0 to 1).             |
| `corridorWidth`   | No       | `3.5`            | 2.4m to 5.2m    | Distance between the left and right video walls in world units.      |
| `driftSpeed`      | No       | `2.0`            | 0 to 4          | Automatic forward cruise speed when idle.                            |

## Good to Know

- Wrap it in a full-height container (like 100vh), or the 3D canvas will not appear.
- Use short muted MP4 clips under 2 MB each so playback stays smooth.

## Speed & Accessibility

| Check            | Details                                                                            |
| ---------------- | ---------------------------------------------------------------------------------- |
| Page weight      | Heavy (26 KB gzip + three)                                                         |
| Off-screen pause | Yes, pauses automatically when scrolled away                                       |
| Phone load       | Heavy                                                                              |
| Reduced motion   | Skips buoyant load rise, pauses auto-drift, and calms water motion                 |
| Keyboard         | ArrowLeft and ArrowRight step clips in Select Mode; Escape exits back to the aisle |
| Screen reader    | Canvas visuals are decorative; provide captions or links alongside if needed       |

## How It Works

- Renders shared-geometry curved video walls with cover-UV aspect lock and contrast-adaptive micro-sharpening.
- Projects a live planar reflection FBO onto a 2-layer obsidian water shader driven by a 192x192 GPU ping-pong wave simulation.
- Clicking a clip runs a 3-beat theater blackout into a horizontal click-to-center rail, exiting via a staggered domino-leaf submergence.
- Automatically gates off-screen video decoders and pauses WebGL rendering when scrolled out of view or tab-hidden.

## Changelog

- **Dec 22, 2026:** Upgraded to true planar FBO liquid water with GPU shallow-water wakes, corridor-wide luminous click ripples, buoyant waterline load, click-to-center hero rail, domino-leaf exit, and H.264 decoder gating.
- **Nov 29, 2026:** Paused videos and rendering on hidden tabs and improved container resize handling.
- **Nov 27, 2026:** Removed shared site helpers so the component copies cleanly into any React app.
