<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# ASCII Motion

> Fluid ASCII video and photo stage · Category: Text · Interaction: Cursor · Added Aug 7, 2026 · Updated Dec 23, 2026

Turns a looping video or photograph into living ASCII characters. Opens with a slow center-out bloom and pixel title, while moving your pointer leaves a smooth fluid trail across the letters.

## At a Glance

| Property          | Value                                                         |
| ----------------- | ------------------------------------------------------------- |
| Category          | Text                                                          |
| Interaction Type  | Cursor                                                        |
| Layout Size       | Fits inside its container                                     |
| Touch Support     | Plays the full ASCII video or photo cleanly on touch screens. |
| Reduced Motion    | Shows static ASCII frame                                      |
| Page Weight       | Heavy (15.2 KB gzip + three)                                  |
| External Packages | `three` (^0.168.0)                                            |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/ascii-motion.json
```

| Package | Version    | Why it is needed                                                |
| ------- | ---------- | --------------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the WebGL fluid simulation and fullscreen ASCII shader. |

## Quick Usage

```tsx
import { AsciiMotion } from "@/components/ascii-motion";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <AsciiMotion />
    </section>
  );
}
```

## When to Use

**Good for:**

- Editorial hero sections rendering looping video in live ASCII
- Full-bleed photography backdrops with a calm fluid pointer trail
- Interactive studio landing pages with instant video or image switching

## Settings (Props)

| Setting         | Required | Default                                                                   | Options         | What it does                                                                     |
| --------------- | -------- | ------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------- |
| `className`     | No       | `""`                                                                      | `string`        | Extra CSS class applied to the outer container.                                  |
| `style`         | No       | —                                                                         | `CSSProperties` | Inline styles applied to the outer container.                                    |
| `mediaType`     | No       | `"video"`                                                                 | video, image    | Switch between the default looping eye video and photograph source.              |
| `title`         | No       | `"ASCII MOTION"`                                                          | `string`        | Pixel-styled display title overlaid at the bottom of the stage. Pass "" to hide. |
| `videoSrc`      | No       | `"/components/ascii-motion/eye-loop.mp4"`                                 | `string`        | Looping video URL rendered when mediaType is "video".                            |
| `imageAlt`      | No       | `"Macro human eye opening and closing rendered in real-time WebGL ASCII"` | `string`        | Accessible description of the ASCII scene.                                       |
| `dpr`           | No       | `2`                                                                       | `number`        | Maximum device pixel ratio for WebGL rendering, capped at 2.                     |
| `cellSize`      | No       | `10`                                                                      | 8px to 18px     | Size of each ASCII character cell in CSS pixels.                                 |
| `hoverRadius`   | No       | `200`                                                                     | 100px to 320px  | Radius in pixels of the fluid pointer wake.                                      |
| `wakeIntensity` | No       | `1.0`                                                                     | 0.4x to 2.2x    | Strength of the GPU fluid wake glyph response.                                   |
| `zoom`          | No       | `1.0`                                                                     | 0.6x to 2x      | Scales the ASCII grid, wake radius, and title together like browser zoom.        |

## Good to Know

- Uses 32 pure ASCII symbols (no letters) so bright highlights and shadows stay crisp.
- Pointer motion shifts character density smoothly along a fluid wake without warping the image.
- Pauses automatically when scrolled off screen or when the browser tab is hidden.

## Speed & Accessibility

| Check            | Details                                          |
| ---------------- | ------------------------------------------------ |
| Page weight      | Heavy (15.2 KB gzip + three)                     |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs) |
| Phone load       | Light                                            |
| Reduced motion   | Shows static ASCII frame                         |
| Keyboard         | Non-blocking visual stage                        |
| Screen reader    | Image role with scene label                      |

## How It Works

- Pointer velocity feeds a multi-pass WebGL fluid simulation that smoothly shifts character density and lean without distorting media UVs.
- A two-pass WebGL2 MRT pipeline evaluates each ASCII cell once at grid resolution, then composites crisp glyphs at full device pixel ratio.

## Inspired From

- [Unseen Studio (2025)](https://2025.unseen.co/): ASCII video hero and fluid pointer wake.

## Changelog

- **Dec 23, 2026:** Rebuilt as ASCII Motion with looping eye video, center-out load reveal, pixel title, and fluid pointer wake.
- **Nov 29, 2026:** Paused background animation when off screen or switching tabs.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
