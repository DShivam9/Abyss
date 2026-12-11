<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Erosion Map

> Scroll-driven procedural noise dissolve between photos · Category: Scroll · Interaction: Scroll · Added Jul 15, 2026 · Updated Nov 29, 2026

Full-bleed photos dissolve into one another as you scroll using procedural wind-swept noise and a glowing edge contour. Choose between linear sweep, spiral vortex, wave, or turbulent shear patterns.

## At a Glance

| Property          | Value                                                                  |
| ----------------- | ---------------------------------------------------------------------- |
| Category          | Scroll                                                                 |
| Interaction Type  | Scroll                                                                 |
| Layout Size       | Fits inside its container                                              |
| Touch Support     | Swipe vertically to drive the WebGL erosion transition between scenes. |
| Reduced Motion    | Softens erosion turbulence and transitions cleanly between layers.     |
| Page Weight       | Medium (6.5 KB gzip)                                                   |
| External Packages | `gsap` (^3.12.5), `@gsap/react` (^2.1.1)                               |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/erosion-map.json
```

| Package       | Version   | Why it is needed                                                               |
| ------------- | --------- | ------------------------------------------------------------------------------ |
| `gsap`        | `^3.12.5` | Drives pinned ScrollTrigger progress and smooth scroll velocity damping.       |
| `@gsap/react` | `^2.1.1`  | Scopes GSAP ScrollTrigger setup and automatic teardown to the React lifecycle. |

## Quick Usage

```tsx
import { ErosionMap } from "@/components/erosion-map";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <ErosionMap />
    </section>
  );
}
```

## When to Use

**Good for:**

- Before-and-after redesign reveals driven by scroll progress
- Full-bleed visual storytelling sections transitioning across photo chapters
- Product feature walkthroughs layering visual states in one frame

**Not ideal for:**

- Interactive HTML elements or clickable buttons inside the dissolving layers
- Very small thumbnails where fine noise contours lose detail

## Settings (Props)

| Setting          | Required | Default    | Options                         | What it does                                                                 |
| ---------------- | -------- | ---------- | ------------------------------- | ---------------------------------------------------------------------------- |
| `className`      | No       | `""`       | `string`                        | Extra CSS class applied to the outer container.                              |
| `style`          | No       | —          | `CSSProperties`                 | Inline styles applied to the outer container.                                |
| `dpr`            | No       | `2`        | `number`                        | Maximum device pixel ratio for the 2D canvas, capped at 2.                   |
| `images`         | No       | —          | `string[]`                      | Ordered image URLs dissolved sequentially as you scroll.                     |
| `scrollProgress` | No       | —          | `number`                        | Optional external normalized scroll progress from 0 to 1.                    |
| `erosionDamper`  | No       | `1.0`      | 0.1 to 10                       | Smoothing factor controlling how fluidly scroll velocity eases into erosion. |
| `noiseScale`     | No       | `0.005`    | 0.001 to 0.02                   | Size scale of the procedural noise cells eating through each photo.          |
| `edgeGlow`       | No       | `1.5`      | 0 to 3                          | Brightness and width multiplier for the glowing dissolve boundary edge.      |
| `octaves`        | No       | `3`        | 1 to 6                          | Number of layered noise octaves for finer edge texture (1 to 6).             |
| `windPattern`    | No       | `"linear"` | linear, vortex, wave, turbulent | Wind field flow shape distorting the erosion pattern.                        |
| `windAngle`      | No       | `180`      | 0° to 360°                      | Primary wind sweep direction in degrees (0 to 360).                          |
| `windStretch`    | No       | `2.5`      | 0.5 to 5                        | Stretch factor elongating noise streaks along the wind axis.                 |
| `curvePower`     | No       | `1.0`      | 0.5 to 4                        | Easing exponent shaping the dissolve curve from linear to exponential.       |

## Good to Know

- Pass your own ordered array of same-orientation photos via images for the cleanest dissolve.
- Adjust windPattern and windAngle to change the direction and shape of the dissolving edge.
- Renders pixel thresholding on a 2D Canvas with zero React state re-renders during scroll.

## Speed & Accessibility

| Check            | Details                                                                     |
| ---------------- | --------------------------------------------------------------------------- |
| Page weight      | Medium (6.5 KB gzip)                                                        |
| Off-screen pause | Yes, pauses automatically when scrolled away                                |
| Phone load       | Medium                                                                      |
| Reduced motion   | Softens erosion turbulence and transitions cleanly between layers.          |
| Keyboard         | Standard page scrolling with Page Up, Page Down, and Arrow keys.            |
| Screen reader    | Decorative full-bleed WebGL backdrop; pair with accessible foreground copy. |

## How It Works

- Pre-computes multi-octave procedural noise warped by the chosen wind pattern into an offscreen height map.
- As wheel or ScrollTrigger progress advances, a 2D Canvas thresholds the height map via a Uint32Array buffer to dissolve the current photo, light up the active boundary contour, and reveal the next layer beneath.

## Changelog

- **Nov 29, 2026:** Ref-driven scroll, visibilitychange, ResizeObserver, responsive canvas font.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
