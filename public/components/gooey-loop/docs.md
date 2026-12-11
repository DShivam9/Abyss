<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Gooey Loop

> Horizontal card reel with melting SVG letter cutouts · Category: Gallery · Interaction: Scroll, Drag, Hover · Added Oct 9, 2026 · Updated Nov 29, 2026

An endless horizontal reel where photos peek through bold letter cutouts. Scroll or drag to slide through the cards, and hover over a card's title to melt the cutout seam into a liquid lens.

## At a Glance

| Property          | Value                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| Category          | Gallery                                                                              |
| Interaction Type  | Scroll, Drag, Hover                                                                  |
| Layout Size       | Fits inside its container                                                            |
| Touch Support     | Swipe across the strip to glide through cards; metaball hover effects skip on touch. |
| Reduced Motion    | Disables automatic drift and skips the opening intro glide.                          |
| Page Weight       | Medium (9.9 KB gzip)                                                                 |
| External Packages | `lenis` (^1.1.13)                                                                    |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/gooey-loop.json
```

| Package | Version   | Why it is needed                                                      |
| ------- | --------- | --------------------------------------------------------------------- |
| `lenis` | `^1.1.13` | Smooths mouse wheel and trackpad scrolling along the horizontal reel. |

## Quick Usage

```tsx
import { GooeyLoop } from "@/components/gooey-loop";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <GooeyLoop />
    </section>
  );
}
```

## When to Use

**Good for:**

- Fashion lookbooks pairing bold titles with full-bleed photos
- Studio portfolios showing client work in an endless strip
- Product teaser strips with oversized typographic masks

**Not ideal for:**

- Pages where users need to read small paragraphs inside cards
- Low-power devices if displaying dozens of active SVG filters at once

## Settings (Props)

| Setting             | Required | Default           | Options           | What it does                                                     |
| ------------------- | -------- | ----------------- | ----------------- | ---------------------------------------------------------------- |
| `className`         | No       | `""`              | `string`          | Extra CSS class applied to the outer wrapper.                    |
| `style`             | No       | —                 | `CSSProperties`   | Inline styles applied to the outer wrapper.                      |
| `title`             | No       | `"GOOEY LOOP"`    | `string`          | Heading shown at the top center of the reel.                     |
| `caption`           | No       | `"SCROLL & DRAG"` | `string`          | Caption shown at the bottom center of the reel.                  |
| `plates`            | No       | `DEFAULT_PLATES`  | `PlateItem[]`     | Custom card plates with cutout text and image URLs.              |
| `scrollSpeed`       | No       | `1.0`             | 0.5x to 3x        | Speed multiplier for mouse wheel and trackpad scrolling.         |
| `parallaxIntensity` | No       | `120`             | 0px to 180px      | Horizontal image drift distance in pixels as cards cross center. |
| `autoDrift`         | No       | `true`            | true, false       | Slowly glide cards from right to left while idle.                |
| `autoDriftSpeed`    | No       | `55`              | 10px/s to 150px/s | Idle glide velocity in pixels per second.                        |

## Good to Know

- Cards scale automatically to fit the container height down to a minimum ratio of 0.52.
- SVG Gaussian blur filters run per card when hovered, then reset to zero blur at rest.
- Supports both mouse wheel scrolling via Lenis and click-or-touch horizontal dragging.

## Speed & Accessibility

| Check            | Details                                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| Page weight      | Medium (9.9 KB gzip)                                                                 |
| Off-screen pause | Yes, pauses automatically when scrolled away                                         |
| Phone load       | Medium                                                                               |
| Reduced motion   | Disables automatic drift and skips the opening intro glide.                          |
| Keyboard         | Standard page scrolling advances the strip; links inside cards remain Tab-focusable. |
| Screen reader    | Card titles and image alt text remain readable in the DOM.                           |

## How It Works

- Three copies of the card list sit on a single track wrapped with modulo math so dragging or scrolling never hits a wall.
- Each card has an inline SVG mask with feGaussianBlur and feColorMatrix filters; moving the cursor over the text strip activates metaball circles that merge and drip across the cutout.

## Changelog

- **Nov 29, 2026:** Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
