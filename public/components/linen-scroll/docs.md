<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Linen Scroll

> Curved linen exhibition scroll feed with velvety idle swells and tabletop cloth folds · Category: Scroll · Interaction: Scroll, Hover · Added Sep 30, 2026 · Updated Dec 16, 2026

Centered editorial photo and video plates glide along varied diagonal axes with axis-matched cylindrical curvature, weighted scroll exhale, smooth velvety idle waves, and compression-buckled tabletop cloth folds under the pointer.

## At a Glance

| Property          | Value                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| Category          | Scroll                                                                       |
| Interaction Type  | Scroll, Hover                                                                |
| Layout Size       | Fits inside its container                                                    |
| Touch Support     | Swipe vertically to glide the curved linen plates along the exhibition feed. |
| Reduced Motion    | Flattens the 3D paper curve, disables hover lift, and uses native scroll.    |
| Page Weight       | Heavy (13.3 KB gzip + three)                                                 |
| External Packages | `three` (^0.168.0), `lenis` (^1.1.13)                                        |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/linen-scroll.json
```

| Package | Version    | Why it is needed                                                   |
| ------- | ---------- | ------------------------------------------------------------------ |
| `three` | `^0.168.0` | Renders the subdivided 3D paper sheets and raking light shaders.   |
| `lenis` | `^1.1.13`  | Provides smooth scroll inertia and velocity that drive paper flex. |

## Quick Usage

```tsx
import { LinenScroll } from "@/components/linen-scroll";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <LinenScroll />
    </section>
  );
}
```

## When to Use

**Good for:**

- Art-directed photo and video lookbooks with numbered editorial spreads
- Architecture, fashion, and studio monographs combining stills and ambient clips
- Long-form visual essays that need tactile depth without heavy page chrome

**Not ideal for:**

- Interactive HTML forms or clickable UI buttons rendered directly over plates
- Pages that cannot spare a WebGL canvas context

## Settings (Props)

| Setting          | Required | Default           | Options         | What it does                                                                    |
| ---------------- | -------- | ----------------- | --------------- | ------------------------------------------------------------------------------- |
| `clothIntensity` | No       | `1.0`             | 0 to 1.8        | Strength of the tabletop cloth folds and velvety idle swells across each plate. |
| `momentumFlex`   | No       | `0.26`            | 0 to 0.6        | Scroll momentum linen belly and weighted exhale settle strength.                |
| `depthParallax`  | No       | `0.55`            | 0 to 1          | Vertical scroll parallax depth travel as plates glide through the stage.        |
| `curvature`      | No       | `0.4`             | 0 to 1          | Directional cylindrical linen curve strength as plates enter and exit.          |
| `spreads`        | No       | `DEFAULT_SPREADS` | `LinenSpread[]` | Ordered solo editorial plates rendered along the centered exhibition stage.     |
| `dpr`            | No       | `1.75`            | `number`        | Maximum device pixel ratio for the WebGL canvas, capped at 1.75.                |
| `className`      | No       | `""`              | `string`        | Extra CSS class applied to the outer container.                                 |
| `style`          | No       | —                 | `CSSProperties` | Inline styles applied to the outer container.                                   |

## Good to Know

- Renders inside its own scrollable container, so give the wrapper a defined height such as h-screen.
- Preserves every image and video at its natural aspect ratio without cropping or stretching.
- Pauses off-screen videos and sleeps its animation loop completely when scrolling settles.

## Speed & Accessibility

| Check            | Details                                                                   |
| ---------------- | ------------------------------------------------------------------------- |
| Page weight      | Heavy (13.3 KB gzip + three)                                              |
| Off-screen pause | Yes, pauses automatically when scrolled away                              |
| Phone load       | Medium                                                                    |
| Reduced motion   | Flattens the 3D paper curve, disables hover lift, and uses native scroll. |
| Keyboard         | Standard container scrolling with Page Up, Page Down, and Arrow keys.     |
| Screen reader    | Editorial spreads expose headings, captions, and plate alt text.          |

## How It Works

- Centered natural-aspect plates glide through a warm exhibition stage along curated diagonal and vertical paths paired with a minimal baseline-aligned museum footer.
- A lazy 36x36 floating-point tabletop cloth solver (hard z >= 0 floor, upward speedbreaker folds) combines with slow velvety idle swells on a 56x56 WebGL mesh shaded by dual studio lights and velvet grazing luster.

## Changelog

- **Dec 16, 2026:** Reworked Paper Curve into Linen Scroll with centered exhibition plates, diagonal cylindrical curvature, velvety idle swells, compression-buckled tabletop cloth folds, and curved glide-in entry.
- **Nov 29, 2026:** Extract webgl hook, scoped canvas, visibilitychange, loseContext, reduced motion.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
