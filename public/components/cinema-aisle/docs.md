<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Cinema Aisle

> 3D curved video corridor · Category: Scroll · Interaction: Scroll, Drag, Hover · Added Sep 3, 2026 · Updated Nov 29, 2026

An endless 3D hall lined with curved video walls and dark floor reflections. Visitors glide forward automatically or scroll to travel faster through the clips.

## At a Glance

| Property          | Value                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Category          | Scroll                                                           |
| Interaction Type  | Scroll, Drag, Hover                                              |
| Layout Size       | Fills screen (100vh)                                             |
| Touch Support     | Swipe vertically to glide faster or reverse through the corridor |
| Reduced Motion    | Stops automatic cruising while keeping manual scroll control     |
| Page Weight       | Heavy (8.7 KB gzip + three)                                      |
| External Packages | `three` (^0.168.0)                                               |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/cinema-aisle.json
```

| Package | Version    | Why it is needed                                                   |
| ------- | ---------- | ------------------------------------------------------------------ |
| `three` | `^0.168.0` | Renders the 3D curved video walls and dark glass floor reflections |

## Quick Usage

```tsx
import { CinemaAisle } from "@/components/cinema-aisle";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <CinemaAisle />
    </section>
  );
}
```

## When to Use

**Good for:**

- Fashion or luxury brand sites streaming campaign reels
- Film studios showcasing trailers and director cuts
- Digital exhibitions featuring looping video installations

**Not ideal for:**

- Static text pages or low-bandwidth mobile landing pages
- Projects without short, compressed looping video clips

## Settings (Props)

| Setting           | Required | Default          | Options         | What it does                                               |
| ----------------- | -------- | ---------------- | --------------- | ---------------------------------------------------------- |
| `className`       | No       | `""`             | `string`        | Extra CSS class added to the outer wrapper.                |
| `style`           | No       | `{}`             | `CSSProperties` | Inline styles added to the outer wrapper.                  |
| `dpr`             | No       | `2`              | `number`        | Pixel density cap for canvas rendering (1 to 2).           |
| `videos`          | No       | `DEFAULT_VIDEOS` | `string[]`      | Looping MP4 video URLs displayed along the corridor walls. |
| `curveFlare`      | No       | `6.2`            | 0 to 10         | How strongly the side walls curve outward.                 |
| `scrollSpeed`     | No       | `1.0`            | 0.5x to 2x      | Multiplier for wheel and touch scroll speed.               |
| `reflectionSheen` | No       | `0.88`           | 0 to 1          | Brightness of the dark glass floor reflections (0 to 1).   |
| `corridorWidth`   | No       | `3.5`            | 2.4m to 5.2m    | Distance between the left and right video walls.           |
| `driftSpeed`      | No       | `2.0`            | 0 to 4          | Automatic forward cruise speed when idle.                  |

## Good to Know

- Wrap it in a full-height container (like 100vh), or the 3D canvas will not appear.
- Use short muted MP4 clips under 2 MB each so playback stays smooth.

## Speed & Accessibility

| Check            | Details                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| Page weight      | Heavy (8.7 KB gzip + three)                                                  |
| Off-screen pause | Yes, pauses automatically when scrolled away                                 |
| Phone load       | Heavy                                                                        |
| Reduced motion   | Stops automatic cruising while keeping manual scroll control                 |
| Keyboard         | Not supported yet                                                            |
| Screen reader    | Canvas visuals are decorative; provide captions or links alongside if needed |

## How It Works

- Arranges curved video panels along parabolic side walls with instanced geometry.
- Renders inverted planar floor reflections with distance fog falloff.
- Pauses all video textures and WebGL rendering when scrolled off screen or tab-hidden.

## Changelog

- **Nov 29, 2026:** Paused videos and rendering on hidden tabs and improved container resize handling.
- **Nov 27, 2026:** Removed shared site helpers so the component copies cleanly into any React app.
