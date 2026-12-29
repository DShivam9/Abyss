<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Reel Carousel

> Curved 3D video carousel with selectable optical edge filters and screening focus · Category: Gallery · Interaction: Scroll, Hover, Click · Added Aug 20, 2026 · Updated Dec 29, 2026

A curved horizontal WebGL video showcase on warm alabaster with infinite auto-drift, mouse-driven 3D camera parallax, four selectable optical edge filters (Defocus, Prism, Frost, Grain), and a staged screening view on click.

## At a Glance

| Property          | Value                                                                     |
| ----------------- | ------------------------------------------------------------------------- |
| Category          | Gallery                                                                   |
| Interaction Type  | Scroll, Hover, Click                                                      |
| Layout Size       | Fits inside its container                                                 |
| Touch Support     | Tap any video frame on touch screens to open its centered screening view. |
| Reduced Motion    | Disables entrance wave, auto-drift, and hover motion.                     |
| Page Weight       | Heavy (23.3 KB gzip + three)                                              |
| External Packages | `three` (^0.168.0)                                                        |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/reel-carousel.json
```

| Package | Version    | Why it is needed                                                                           |
| ------- | ---------- | ------------------------------------------------------------------------------------------ |
| `three` | `^0.168.0` | Renders the curved WebGL video carousel, 3D wordmark, and multi-pass optical edge filters. |

## Quick Usage

```tsx
import { ReelCarousel } from "@/components/reel-carousel";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <ReelCarousel />
    </section>
  );
}
```

## When to Use

**Good for:**

- Design studio and agency portfolios showcasing client film reels in a curved horizontal strip
- Editorial showcase sections where video work needs clean focus without card chrome
- Interactive showreel galleries with customizable optical edge treatments

## Settings (Props)

| Setting          | Required | Default           | Options                                           | What it does                                                                              |
| ---------------- | -------- | ----------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `items`          | No       | `DEFAULT_ITEMS`   | `ReelCarouselItem[]`                              | Video or image reels displayed in the horizontal WebGL filmstrip.                         |
| `title`          | No       | `"Reel Carousel"` | `string`                                          | Minimal gallery title floating in the upper negative space. Pass an empty string to hide. |
| `edgeFilter`     | No       | `"anamorphic"`    | anamorphic, spectral, silk, mist                  | Optical edge filter applied to the outer curved wings of the filmstrip.                   |
| `driftSpeed`     | No       | `0.22`            | 0 to 0.6                                          | Ambient horizontal auto-drift speed (set to 0 for manual wheel scroll only).              |
| `curveDepth`     | No       | `0.78`            | 0.2 to 1.3                                        | Concave 3D recession depth of the curved center bowl.                                     |
| `edgeFlare`      | No       | `0.64`            | 0.15 to 1.1                                       | Vertical V-mouth flare strength at the outer left and right edges.                        |
| `filterStrength` | No       | `1`               | 0 to 1.6                                          | Intensity multiplier for the active outer edge filter (0 disables the filter).            |
| `enableAudio`    | No       | `true`            | true, false                                       | Play a subtle tactile click sound when focusing or closing a video.                       |
| `onSelectItem`   | No       | —                 | `(item: ReelCarouselItem, index: number) => void` | Called when a visitor clicks a video into center focus.                                   |
| `className`      | No       | `""`              | `string`                                          | Extra CSS class applied to the outer container.                                           |
| `style`          | No       | —                 | `CSSProperties`                                   | Inline styles applied to the outer container.                                             |

## Good to Know

- Choose from four optical edge filters via edgeFilter: anamorphic (Defocus), spectral (Prism), silk (Frost), or mist (Grain).
- Set title="" to hide the curved 3D heading above the centered video.
- Set enableAudio={false} to mute the subtle Web Audio click when opening or closing a reel.

## Speed & Accessibility

| Check            | Details                                                     |
| ---------------- | ----------------------------------------------------------- |
| Page weight      | Heavy (23.3 KB gzip + three)                                |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs)            |
| Phone load       | Medium                                                      |
| Reduced motion   | Disables entrance wave, auto-drift, and hover motion.       |
| Keyboard         | Press Escape to close an open video.                        |
| Screen reader    | Stage renders as a labeled region with accessible controls. |

## How It Works

- Renders an infinite-wrapping strip of 16:9 video planes in Three.js with a symmetric concave center curve and flaring outer wings.
- Runs a multi-pass separable Gaussian post-processing pipeline that shifts focus with 3D camera parallax and applies the selected optical edge filter.
- On click, glides the chosen reel to center, crawls the active filter across neighboring clips, sweeps them cleanly out along the curve, and opens a centered screening view with a live progress rail.

## Changelog

- **Dec 29, 2026:** Rebuilt as Reel Carousel with curved 3D WebGL filmstrip, four selectable edge filters, and staged click screening.
- **Nov 29, 2026:** Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
