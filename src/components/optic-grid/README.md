<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Optic Grid

> Photo grid with FLIP layout morphing and optical filters · Category: Gallery · Interaction: Hover, Click · Added Sep 24, 2026 · Updated Nov 29, 2026

A 30-photo grid that morphs smoothly between six layouts using GSAP Flip. Includes a scale stepper and optional mid-transition optical filter effects like bloom, halide, and cyanotype.

## At a Glance

| Property          | Value                                                                         |
| ----------------- | ----------------------------------------------------------------------------- |
| Category          | Gallery                                                                       |
| Interaction Type  | Hover, Click                                                                  |
| Layout Size       | Fits inside its container                                                     |
| Touch Support     | Tap any grid tile on touch screens to toggle the magnified focus view.        |
| Reduced Motion    | Switches grid modes and scale immediately without FLIP flight or filter blur. |
| Page Weight       | Medium (7.7 KB gzip)                                                          |
| External Packages | `gsap` (^3.12.5)                                                              |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/optic-grid.json
```

| Package | Version   | Why it is needed                                                                        |
| ------- | --------- | --------------------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Powers Flip layout recording, easing curves, and mid-flight optical filter transitions. |

## Quick Usage

```tsx
import { OpticGrid } from "@/components/optic-grid";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <OpticGrid />
    </section>
  );
}
```

## When to Use

**Good for:**

- Photo archives switching between dense contact sheets and editorial grids
- Asset libraries where visitors adjust thumbnail density on the fly
- Visual portfolios showcasing many pieces without page reloads

**Not ideal for:**

- Layouts where each card needs long text captions or forms
- Very small mobile widgets where a 6-mode toolbar feels crowded

## Settings (Props)

| Setting        | Required | Default     | Options          | What it does                                                          |
| -------------- | -------- | ----------- | ---------------- | --------------------------------------------------------------------- |
| `className`    | No       | `""`        | `string`         | Extra CSS class applied to the outer container.                       |
| `style`        | No       | —           | `CSSProperties`  | Inline styles applied to the outer container.                         |
| `defaultMode`  | No       | `"contact"` | `OpticGridMode`  | Starting grid layout preset.                                          |
| `defaultFx`    | No       | `"none"`    | `OpticGridFx`    | Optical filter preset applied mid-transition when layouts morph.      |
| `defaultScale` | No       | `"75"`      | `OpticGridScale` | Starting grid zoom percentage.                                        |
| `showControls` | No       | `true`      | `boolean`        | Show the built-in top toolbar for layout, filter, and scale controls. |

## Good to Know

- Hide the built-in top toolbar with showControls={false} if you want to drive layout and scale from your own UI.
- Runs zero background animation loop; GSAP only animates when the visitor switches mode or scale.
- Optical filter presets only apply during movement and return cleanly to neutral at rest.

## Speed & Accessibility

| Check            | Details                                                                       |
| ---------------- | ----------------------------------------------------------------------------- |
| Page weight      | Medium (7.7 KB gzip)                                                          |
| Off-screen pause | Yes, pauses automatically when scrolled away                                  |
| Phone load       | Light                                                                         |
| Reduced motion   | Switches grid modes and scale immediately without FLIP flight or filter blur. |
| Keyboard         | Tab between grid tiles and press Enter or Space to toggle focus.              |
| Screen reader    | Grid cells preserve image alt attributes and interactive button roles.        |

## How It Works

- Before changing layout class or scale, GSAP Flip records every image's screen rectangle.
- React updates the CSS grid topology, and Flip animates each photo from its old slot to its new slot along staggered Z-depth arcs while optionally blending a CSS filter preset mid-flight.

## Changelog

- **Nov 29, 2026:** Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
