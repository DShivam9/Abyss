<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Scroll Expand

> Split photo formations expanding smoothly into one full-bleed frame · Category: Scroll · Interaction: Scroll · Added Sep 26, 2026 · Updated Dec 23, 2026

Opens with a per-word display reveal and inline formation switcher (Center, Pinwheel, Cascade, Arch), scrolls a single photograph smoothly into view with subtle window parallax, then expands into full-bleed with a word-by-word closing beat.

## At a Glance

| Property          | Value                                                                           |
| ----------------- | ------------------------------------------------------------------------------- |
| Category          | Scroll                                                                          |
| Interaction Type  | Scroll                                                                          |
| Layout Size       | Fits inside its container                                                       |
| Touch Support     | Swipe vertically to glide through the formation split and full-bleed expansion. |
| Reduced Motion    | Shows the active formation immediately.                                         |
| Page Weight       | Medium (12.4 KB gzip)                                                           |
| External Packages | `gsap` (^3.12.5)                                                                |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/scroll-expand.json
```

| Package | Version   | Why it is needed                                 |
| ------- | --------- | ------------------------------------------------ |
| `gsap`  | `^3.12.5` | Runs the opening per-word masked display reveal. |

## Quick Usage

```tsx
import { ScrollExpand } from "@/components/scroll-expand";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <ScrollExpand />
    </section>
  );
}
```

## When to Use

**Good for:**

- Editorial story chapters expanding a divided hero photograph into full-bleed
- Campaign reveals pairing a clean typographic opening with scroll-driven parallax
- Case studies framing a centerpiece image with live gutter, span, and parallax controls

## Settings (Props)

| Setting         | Required | Default                 | Options                         | What it does                                                                   |
| --------------- | -------- | ----------------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| `imageAlt`      | No       | —                       | `string`                        | Accessible description for the unified composition image.                      |
| `items`         | No       | —                       | `ScrollExpandItem[]`            | Optional item override when supplying a hero photograph via array.             |
| `headline`      | No       | `DEFAULT_HEADLINE`      | `string`                        | Opening title displayed before scrolling begins.                               |
| `scrollPrompt`  | No       | `DEFAULT_SCROLL_PROMPT` | `string`                        | Scroll instruction displayed beneath the opening title.                        |
| `outroHeadline` | No       | —                       | `string`                        | Closing editorial phrase revealed word by word as you scroll past full-bleed.  |
| `variant`       | No       | `"center"`              | center, pinwheel, cascade, arch | Starting formation layout: Center (1), Pinwheel (2), Cascade (3), or Arch (4). |
| `panelGap`      | No       | `14`                    | 6px to 28px                     | Dark gutter spacing between split panels in pixels.                            |
| `heroSpan`      | No       | `50`                    | 38% to 60%                      | Starting width of the center hero panel as a percentage of container width.    |
| `parallaxDepth` | No       | `1.0`                   | 0x to 1.8x                      | Vertical parallax intensity across the split frames and full-bleed photo.      |
| `className`     | No       | `""`                    | `string`                        | Extra CSS class applied to the outer container.                                |
| `style`         | No       | —                       | `CSSProperties`                 | Inline styles applied to the outer container.                                  |

## Good to Know

- Includes four switchable formations (Center, Pinwheel, Cascade, and Arch), each paired with its own curated WebP photograph and closing line.
- Two-stage damped virtual scroll delivers identical velvet glide on 60Hz, 120Hz, and 240Hz displays.
- Supports mouse wheel, trackpad, touch swipe, and keyboard Arrow, Page, Home, and End navigation.

## Speed & Accessibility

| Check            | Details                                          |
| ---------------- | ------------------------------------------------ |
| Page weight      | Medium (12.4 KB gzip)                            |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs) |
| Phone load       | Medium                                           |
| Reduced motion   | Shows the active formation immediately.          |
| Keyboard         | Arrow, Page, Space, Home, and End keys.          |
| Screen reader    | Titles, switcher, and alt text in DOM.           |

## How It Works

- A single full-stage photograph sits beneath a dynamic SVG aperture mask that renders each formation cleanly with uniform raw brightness and zero layout reflow.
- A two-stage critically-damped virtual scroll loop drives 1:1 section travel, internal photo parallax, per-variant formation expansion, and word-by-word closing typography.

## Changelog

- **Dec 23, 2026:** Renamed Polyptych Formation to Scroll Expand with four switchable formations (Center, Pinwheel, Cascade, Arch), two-stage damped scroll, per-word reveals, and live controls.
- **Nov 29, 2026:** Extract scroll hook, container units, reduced motion, and peer dependencies.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
