<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Polyptych Formation

> Pinned scroll reveal compressing multi-panel photos · Category: Scroll · Interaction: Scroll · Added Sep 26, 2026 · Updated Nov 29, 2026

Opens with a center shutter and stacked title lines, then pins while you scroll to pull surrounding photo panels inward into a balanced multi-frame grid.

## At a Glance

| Property          | Value                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- |
| Category          | Scroll                                                                             |
| Interaction Type  | Scroll                                                                             |
| Layout Size       | Fits inside its container                                                          |
| Touch Support     | Swipe vertically to scroll through the multi-panel split formation.                |
| Reduced Motion    | Skips the opening shutter and shows the compressed panel layout without scrubbing. |
| Page Weight       | Medium (5.9 KB gzip)                                                               |
| External Packages | `gsap` (^3.12.5), `lenis` (^1.1.13)                                                |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/polyptych-formation.json
```

| Package | Version   | Why it is needed                                                            |
| ------- | --------- | --------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Runs the intro shutter timeline and pinned ScrollTrigger panel compression. |
| `lenis` | `^1.1.13` | Smooths vertical wheel and touch scrolling across the pinned section.       |

## Quick Usage

```tsx
import { PolyptychFormation } from "@/components/polyptych-formation";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <PolyptychFormation />
    </section>
  );
}
```

## When to Use

**Good for:**

- Product breakdowns pairing one hero shot with flanking detail views
- Long-form editorial stories with a dramatic visual chapter break
- Case studies revealing supporting work around a finished centerpiece

**Not ideal for:**

- Short pages without enough vertical room for a pinned scroll track
- Interactive galleries where visitors need to click individual images

## Settings (Props)

| Setting      | Required | Default                   | Options           | What it does                                                                                                  |
| ------------ | -------- | ------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `items`      | No       | `DEFAULT_POLYPTYCH_ITEMS` | `PolyptychItem[]` | Seven photo panel items mapped by role (hero, midLeft, midRight, topLeft, topRight, bottomLeft, bottomRight). |
| `introLines` | No       | `DEFAULT_INTRO_LINES`     | `string[]`        | Lines displayed on the opening placard before scroll compression begins.                                      |
| `outroLines` | No       | `DEFAULT_OUTRO_LINES`     | `string[]`        | Lines revealed after the panels finish compressing into alignment.                                            |
| `className`  | No       | `""`                      | `string`          | Extra CSS class applied to the outer container.                                                               |
| `style`      | No       | —                         | `CSSProperties`   | Inline styles applied to the outer container.                                                                 |

## Good to Know

- Uses a 2800px pinned scroll distance so give the section room inside a scrollable container or page.
- Pass exactly 7 items with matching role keys (hero, midLeft, midRight, topLeft, topRight, bottomLeft, bottomRight).
- Opposing inner image offsets keep each photo framed cleanly while its panel resizes.

## Speed & Accessibility

| Check            | Details                                                                            |
| ---------------- | ---------------------------------------------------------------------------------- |
| Page weight      | Medium (5.9 KB gzip)                                                               |
| Off-screen pause | Yes, pauses automatically when scrolled away                                       |
| Phone load       | Medium                                                                             |
| Reduced motion   | Skips the opening shutter and shows the compressed panel layout without scrubbing. |
| Keyboard         | Standard page scrolling with Page Up, Page Down, and Arrow keys.                   |
| Screen reader    | Headings and panel labels stay in standard semantic HTML.                          |

## How It Works

- On mount, a GSAP timeline closes a vertical shutter and reveals the intro title lines.
- As you scroll, Lenis feeds smooth progress into a pinned ScrollTrigger that narrows the center panel from full width to 50% while pulling side, top, and bottom panels inward with counter-parallax offsets.

## Changelog

- **Nov 29, 2026:** Extract scroll hook, container units, reduced motion, and lenis peer dep.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
