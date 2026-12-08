<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Ripple Scramble

> Canvas text field with click shockwave glyph scramble · Category: Text · Interaction: Click, Cursor · Added Aug 7, 2026 · Updated Nov 29, 2026

A dense wall of typography rendered on HTML5 Canvas. Clicking anywhere sends a circular wave outward that scrambles letters into symbols and lifts them slightly before resolving back into crisp text.

## At a Glance

| Property          | Value                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| Category          | Text                                                                                 |
| Interaction Type  | Click, Cursor                                                                        |
| Layout Size       | Fits inside its container                                                            |
| Touch Support     | Tap any word or headline on touch devices to trigger the character scramble ripple.  |
| Reduced Motion    | Renders the static typography field cleanly without wave motion or glyph scrambling. |
| Page Weight       | Light (8.1 KB gzip)                                                                  |
| External Packages | None (React only)                                                                    |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/ripple-scramble.json
```

No extra packages needed.

## Quick Usage

```tsx
import { RippleScramble } from "@/components/ripple-scramble";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <RippleScramble />
    </section>
  );
}
```

## When to Use

**Good for:**

- Brand manifesto pages and about sections with interactive text backgrounds
- Developer tool or security product hero backdrops
- Playful 404 screens that react to every click and pointer pass

**Not ideal for:**

- Selectable or copyable article text (rendered onto a Canvas element)
- Content that screen readers must read word-for-word

## Settings (Props)

| Setting            | Required | Default     | Options                            | What it does                                                   |
| ------------------ | -------- | ----------- | ---------------------------------- | -------------------------------------------------------------- |
| `className`        | No       | `""`        | `string`                           | Extra CSS class applied to the outer container.                |
| `style`            | No       | —           | `CSSProperties`                    | Inline styles applied to the outer container.                  |
| `dpr`              | No       | `2`         | `number`                           | Maximum device pixel ratio for the 2D canvas, capped at 2.     |
| `variant`          | No       | `"classic"` | classic, editorial, matrix, nebula | Color theme and scramble glyph character set.                  |
| `waveSpeed`        | No       | `950`       | 400px/s to 2000px/s                | Outward expansion speed of click ripples in pixels per second. |
| `scrambleDuration` | No       | `340`       | 80ms to 800ms                      | Milliseconds a letter stays scrambled before resolving back.   |
| `fontSize`         | No       | `24`        | 24px to 28px                       | Font size in pixels for the canvas typography grid.            |
| `lineHeightScale`  | No       | `1.65`      | 1.3x to 2.2x                       | Vertical line-height multiplier between rows of text.          |
| `staticOpacity`    | No       | `0.32`      | 0.1 to 0.8                         | Resting text opacity when no wave is passing through.          |

## Good to Know

- Choose from four visual presets via variant: classic, editorial, matrix, or nebula.
- The canvas loop sleeps completely at rest and wakes only while a wave or cursor wake is active.
- Zero external dependencies; runs purely on React and HTML5 Canvas 2D.

## Speed & Accessibility

| Check            | Details                                                                                |
| ---------------- | -------------------------------------------------------------------------------------- |
| Page weight      | Light (8.1 KB gzip)                                                                    |
| Off-screen pause | Yes, pauses automatically when scrolled away                                           |
| Phone load       | Light                                                                                  |
| Reduced motion   | Renders the static typography field cleanly without wave motion or glyph scrambling.   |
| Keyboard         | Interactive triggers remain Tab-focusable and activate with Enter or Space.            |
| Screen reader    | Maintains the full original text in an accessible label while visual letters scramble. |

## How It Works

- On mount and resize, the hook lays out every character's exact pixel coordinates into a flat array on a high-DPI 2D Canvas.
- Clicking adds an expanding circle to the active wave list; characters inside the wave ring swap temporarily to preset glyphs and lift vertically, then decode back as the ring passes.

## Changelog

- **Nov 29, 2026:** Wake/sleep canvas loop, visibilitychange, ResizeObserver, dpr prop.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
