<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Hover Media Stream

> Typography list that reveals video clips on hover · Category: Text · Interaction: Hover · Added Aug 20, 2026 · Updated Nov 29, 2026

A bold editorial list where hovering any title opens a video or image frame, expands a striped baseline underneath, and tints the background with the clip's colors.

## At a Glance

| Property          | Value                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| Category          | Text                                                                                 |
| Interaction Type  | Hover                                                                                |
| Layout Size       | Fits inside its container                                                            |
| Touch Support     | Tap any headline row on touch screens to reveal its floating media preview.          |
| Reduced Motion    | Reveals hovered media and text colors directly without clip-path or line animations. |
| Page Weight       | Medium (6.8 KB gzip)                                                                 |
| External Packages | `gsap` (^3.12.5)                                                                     |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/hover-media-stream.json
```

| Package | Version   | Why it is needed                                                                |
| ------- | --------- | ------------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Animates clip-path media reveals, baseline strands, and ambient backdrop fades. |

## Quick Usage

```tsx
import { HoverMediaStream } from "@/components/hover-media-stream";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <HoverMediaStream />
    </section>
  );
}
```

## When to Use

**Good for:**

- Agency index pages previewing short film or case study clips on hover
- Portfolio project lists pairing large titles with live video reels
- Production studio rosters showing motion teasers without leaving the page

**Not ideal for:**

- Touch-only mobile pages where hover gestures are not available
- Long lists with dozens of heavy unoptimized video files

## Settings (Props)

| Setting             | Required | Default         | Options             | What it does                                                               |
| ------------------- | -------- | --------------- | ------------------- | -------------------------------------------------------------------------- |
| `items`             | No       | `DEFAULT_ITEMS` | `StreamMediaItem[]` | Rows with titles, video or image sources, and optional highlight palettes. |
| `backdropBlur`      | No       | `80`            | 20px to 150px       | Blur radius in pixels applied to the ambient background video layer.       |
| `ambientBrightness` | No       | `0.4`           | 0.05 to 0.8         | Maximum opacity of the blurred ambient background layer.                   |
| `lineDuration`      | No       | `1.25`          | 0.4s to 2.5s        | Duration in seconds for the expanding baseline strands on hover.           |
| `fontSize`          | No       | `62`            | 28px to 96px        | Base font size in pixels for the list titles.                              |
| `enableAudio`       | No       | `true`          | `boolean`           | Play a short synthesized click sound when hovering rows.                   |
| `className`         | No       | `""`            | `string`            | Extra CSS class applied to the outer container.                            |
| `style`             | No       | —               | `CSSProperties`     | Inline styles applied to the outer container.                              |

## Good to Know

- Set enableAudio={false} to mute the short Web Audio click on row hover.
- Browser audio unlocks after the visitor's first click or keypress on the page.
- Give the container an explicit height so the blurred ambient backdrop stays neatly framed.

## Speed & Accessibility

| Check            | Details                                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| Page weight      | Medium (6.8 KB gzip)                                                                 |
| Off-screen pause | Yes, pauses automatically when scrolled away                                         |
| Phone load       | Medium                                                                               |
| Reduced motion   | Reveals hovered media and text colors directly without clip-path or line animations. |
| Keyboard         | Headline links stay Tab-focusable; hover previews are decorative.                    |
| Screen reader    | Headlines render as standard accessible text rows.                                   |

## How It Works

- Each row wires mouseenter and mouseleave listeners inside a single GSAP context.
- Hovering unrolls the media box via CSS clip-path, animates a multi-strand baseline under the text, crossfades a blurred ambient video layer behind the list, and triggers a subtle Web Audio tick.

## Changelog

- **Nov 29, 2026:** Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
