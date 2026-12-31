<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Silk Carousel

> A diagonal cloth gallery where images ripple like silk and open with color-matched cards · Category: Scroll · Interaction: Scroll, Hover, Click · Added Sep 30, 2026 · Updated Dec 31, 2026

Images glide diagonally across the screen with soft cloth motion as you scroll, drag, or hover. Click any image to bring it forward beside a matching detail card you can scroll through, with smooth waves on every move.

## At a Glance

| Property | Value |
| --- | --- |
| Category | Scroll |
| Interaction Type | Scroll, Hover, Click |
| Layout Size | Fits inside its container |
| Touch Support | Scroll or drag to move through images, or click any image to view its details. |
| Reduced Motion | Turns off cloth waves and intro motion for instant flat placement. |
| Page Weight | Heavy (38 KB gzip + three) |
| External Packages | `three` (^0.168.0) |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/silk-carousel.json
```

| Package | Version | Why it is needed |
| --- | --- | --- |
| `three` | `^0.168.0` | Renders the cloth gallery images, waving title tags, and focus cards. |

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
- Lookbooks, portfolios, and image galleries that need soft fabric motion
- Visual stories where each image opens with its own color-matched card
- Full-height gallery sections that feel alive under scroll and cursor movement

## Settings (Props)

| Setting | Required | Default | Options | What it does |
| --- | --- | --- | --- | --- |
| `scrollSpeed` | No | `1.0` | 0.5 to 2 | Scroll responsiveness and glide speed. |
| `clothWave` | No | `1.0` | 0 to 2 | Strength of cloth billowing and hover ripples across images. |
| `bannerWind` | No | `1.0` | 0 to 2 | Live wave strength on the Silk and Carousel banner tags. |
| `imageGap` | No | `20` | 0px to 80px | Spacing in pixels between images along the diagonal rail. |
| `spreads` | No | `DEFAULT_SPREADS` | `SilkSpread[]` | Ordered images and detail cards displayed along the diagonal cloth marquee. |
| `dpr` | No | `1.75` | `number` | Maximum device pixel ratio for the WebGL canvas, capped at 2. |
| `className` | No | `""` | `string` | Extra CSS class applied to the outer container. |
| `style` | No | — | `CSSProperties` | Inline styles applied to the outer container. |

## Good to Know

- Give the container an explicit height such as h-screen.
- Fits any image aspect ratio cleanly without stretching.
- Pauses automatically when scrolled out of view or when the tab is hidden.

## Speed & Accessibility

| Check | Details |
| --- | --- |
| Page weight | Heavy (38 KB gzip + three) |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs) |
| Phone load | Medium |
| Reduced motion | Turns off cloth waves and intro motion for instant flat placement. |
| Keyboard | Arrow keys move between images; Escape closes the open card. |
| Screen reader | Reads the gallery title and the open image details. |

## How It Works

- Each image behaves like a soft cloth sheet that bends smoothly with scroll momentum and cursor movement, then rests flat when idle.
- Clicking an image brings it forward while nearby images gently ripple aside, opening a matching scrollable card tinted to the image's main color.

## Inspired From

- [Jesper Landberg · Codrops](https://tympanus.net/Demos/ClothCarousel/): Inspired by the Codrops Cloth Carousel study, reimagined with a diagonal layout, waving silk title tags, and color-matched detail cards.

## Changelog

- **Dec 31, 2026:** Rebuilt and renamed as Silk Carousel with a stepped page-load reveal, waving silk title tags, and color-matched detail cards.
- **Nov 29, 2026:** Added automatic off-screen pause, tab visibility handling, and reduced-motion support.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
