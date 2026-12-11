<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Parallax Bleed

> Stacked full-bleed photo sections with edge blur falloff · Category: Scroll · Interaction: Scroll · Added Jul 29, 2026 · Updated Nov 27, 2026

Four full-bleed editorial sections stacked in a smooth scroll flow. Each photo glides inside its frame with inertial parallax while customizable optical edge vignettes soften the seams between chapters.

## At a Glance

| Property          | Value                                                                             |
| ----------------- | --------------------------------------------------------------------------------- |
| Category          | Scroll                                                                            |
| Interaction Type  | Scroll                                                                            |
| Layout Size       | Fits inside its container                                                         |
| Touch Support     | Swipe vertically on touch devices to scroll smoothly through the parallax frames. |
| Reduced Motion    | Disables inertial momentum and reduces internal parallax travel.                  |
| Page Weight       | Light (5.8 KB gzip)                                                               |
| External Packages | None (React only)                                                                 |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/parallax-bleed.json
```

No extra packages needed.

## Quick Usage

```tsx
import { ParallaxBleed } from "@/components/parallax-bleed";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <ParallaxBleed />
    </section>
  );
}
```

## When to Use

**Good for:**

- Chapter-based brand stories and campaign landing pages
- Hardware or physical product showcases using full-bleed imagery
- Editorial case studies transitioning smoothly across four visual beats

**Not ideal for:**

- Dense text articles or multi-column documentation pages
- Small inline cards where full-bleed parallax feels cramped

## Settings (Props)

| Setting             | Required | Default                  | Options                                | What it does                                                                      |
| ------------------- | -------- | ------------------------ | -------------------------------------- | --------------------------------------------------------------------------------- |
| `sections`          | No       | `DEFAULT_BLEED_SECTIONS` | `BleedSection[]`                       | Ordered full-bleed sections with title, subtitle, alignment class, and image URL. |
| `parallaxIntensity` | No       | `100`                    | 10% to 150%                            | Internal image parallax travel percentage (10 to 150).                            |
| `blurDepth`         | No       | `280`                    | 120px to 400px                         | Pixel height of the progressive edge blur between sections.                       |
| `blurVariant`       | No       | `"pure"`                 | pure, refractive, liquid, crt, thermal | Visual filter style used for the edge transition overlay.                         |
| `indicatorStyle`    | No       | `"dots"`                 | dashes, dots, hidden                   | Visual style for the side scroll progress indicator.                              |
| `imageBrightness`   | No       | `90`                     | 50% to 120%                            | Brightness percentage applied to background photos to keep text legible.          |
| `scrollProgress`    | No       | `0`                      | `number`                               | External normalized scroll progress from 0 to 1.                                  |
| `className`         | No       | `""`                     | `string`                               | Extra CSS class applied to the outer container.                                   |
| `style`             | No       | `{}`                     | `CSSProperties`                        | Inline styles applied to the outer container.                                     |

## Good to Know

- Pick from five edge falloff styles via blurVariant: pure, refractive, liquid, crt, or thermal.
- Adjust imageBrightness so white overlay titles stay readable on bright photos.
- Zero external dependencies; the animation loop sleeps automatically once scroll momentum settles.

## Speed & Accessibility

| Check            | Details                                                            |
| ---------------- | ------------------------------------------------------------------ |
| Page weight      | Light (5.8 KB gzip)                                                |
| Off-screen pause | Yes, pauses automatically when scrolled away                       |
| Phone load       | Light                                                              |
| Reduced motion   | Disables inertial momentum and reduces internal parallax travel.   |
| Keyboard         | Standard page scrolling with Page Up, Page Down, and Arrow keys.   |
| Screen reader    | Section titles and image alt text remain in normal document order. |

## How It Works

- Wheel and touch deltas feed a damped virtual scroll target inside a wake/sleep requestAnimationFrame loop.
- Each section updates its image and headline via translate3d transforms based on scroll progress, while an optional BlurOverlay renders progressive edge vignettes between frames.

## Changelog

- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
