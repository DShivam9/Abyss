<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Silk Carousel

> Diagonal 3D XPBD silk marquee with animated banner tags and vibrant die-cut focus folios · Category: Scroll · Interaction: Scroll, Hover, Click · Added Sep 30, 2026 · Updated Dec 31, 2026

Twelve editorial prints glide along a diagonal 3D silk marquee with real XPBD cloth physics, a 4-channel domino page-load reveal, mirror-anchored WebGL banner tags with punched eyelets, and a 2-act click focus view paired with color-matched die-cut specification folios.

## At a Glance

| Property          | Value                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Category          | Scroll                                                                                                                                           |
| Interaction Type  | Scroll, Hover, Click                                                                                                                             |
| Layout Size       | Fits inside its container                                                                                                                        |
| Touch Support     | Scroll or drag along the diagonal marquee to billow the silk prints, or click any print to inspect alongside its scrollable specification folio. |
| Reduced Motion    | Disables cloth billowing, intro choreography, and banner waves with flat instant positioning.                                                    |
| Page Weight       | Heavy (37.3 KB gzip + three)                                                                                                                     |
| External Packages | `three` (^0.168.0)                                                                                                                               |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/silk-carousel.json
```

| Package | Version    | Why it is needed                                                               |
| ------- | ---------- | ------------------------------------------------------------------------------ |
| `three` | `^0.168.0` | Renders the XPBD silk plates, die-cut focus folio, and GLSL banner title tags. |

## Quick Usage

```tsx
import { SilkCarousel } from "@/components/silk-carousel";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <SilkCarousel />
    </section>
  );
}
```

## When to Use

**Good for:**

- Art-directed photo lookbooks and studio monographs with physical textile depth
- Editorial archives and poster collections that need tactile scroll and click inspection
- Showcase stages where every plate reveals color-matched artwork notes on a live cloth sheet

## Settings (Props)

| Setting         | Required | Default           | Options         | What it does                                                        |
| --------------- | -------- | ----------------- | --------------- | ------------------------------------------------------------------- |
| `clothSoftness` | No       | `0.65`            | 0.1 to 1.2      | Softness of the XPBD cloth constraints and flat-return tension.     |
| `airDrag`       | No       | `1.0`             | 0 to 2          | Aerodynamic drag along each sheet's surface normal during motion.   |
| `weaveSheen`    | No       | `0.4`             | 0 to 1          | Grazing studio sheen across fabric folds.                           |
| `scrollFlow`    | No       | `1.0`             | 0.4 to 1.6      | Glide speed and responsiveness of the orbital scroll.               |
| `spreads`       | No       | `DEFAULT_SPREADS` | `SilkSpread[]`  | Ordered editorial plates arranged around the tilted 3D cloth orbit. |
| `dpr`           | No       | `1.75`            | `number`        | Maximum device pixel ratio for the WebGL canvas, capped at 2.       |
| `className`     | No       | `""`              | `string`        | Extra CSS class applied to the outer container.                     |
| `style`         | No       | —                 | `CSSProperties` | Inline styles applied to the outer container.                       |

## Good to Know

- Renders inside its own self-contained stage, so give the wrapper a defined height such as h-screen.
- Automatically cover-fits any image aspect ratio into each cloth sheet without stretching.
- Pauses its WebGL loop automatically when scrolled off-screen or when the browser tab is hidden.

## Speed & Accessibility

| Check            | Details                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Page weight      | Heavy (37.3 KB gzip + three)                                                                  |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs)                                              |
| Phone load       | Medium                                                                                        |
| Reduced motion   | Disables cloth billowing, intro choreography, and banner waves with flat instant positioning. |
| Keyboard         | Arrow keys and Page Up/Down step through plates; Escape releases a focused print.             |
| Screen reader    | Exposes the Silk Carousel title and live focused artwork notes in accessible regions.         |

## How It Works

- Each plate runs a 21x28 zero-gravity XPBD particle cloth solver with structural, shear, and bend constraints, normal air-drag billowing, pointer air-brush ripples, and automatic flat-iron sleep.
- Two 3D WebGL atelier title tags run a dedicated GLSL 3-harmonic silk banner shader with punched alpha-cutout eyelets, pin-catch drop entrance, and staggered per-letter ribbon rolls on scroll.
- Clicking any plate freezes the rail, fires an air shockwave into neighboring sheets, lifts the hero along a 3D arc, and glides in a scrollable borderless die-cut folio tinted to the print's signature color.

## Inspired From

- [Jesper Landberg / Codrops](https://tympanus.net/Demos/ClothCarousel/): Inspired by the original Codrops Cloth Carousel study, rebuilt with diagonal XPBD choreography, atelier banner tags, and die-cut folios.

## Changelog

- **Dec 31, 2026:** Rebuilt and renamed as Silk Carousel with a 4-channel domino page load, critically-damped silk scroll, WebGL punched-eyelet banner tags, and vibrant 12-cut focus folios.
- **Nov 29, 2026:** Extracted WebGL hook, scoped canvas, visibility pause, context loss handling, and reduced motion.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
