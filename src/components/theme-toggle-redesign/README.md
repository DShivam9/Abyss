<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Theme Toggle Redesign

> Physical push dial and hanging lamp cord theme switch · Category: Interaction · Interaction: Click, Drag · Added Aug 26, 2026 · Updated Nov 27, 2026

Two tactile light and dark mode switches in one component: a 3D push dial that expands a circular wave across the stage, and a hanging lamp cord simulated with 28-bead Verlet physics and optional click audio.

## At a Glance

| Property          | Value                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------- |
| Category          | Interaction                                                                           |
| Interaction Type  | Click, Drag                                                                           |
| Layout Size       | Fits inside its container                                                             |
| Touch Support     | Tap or drag the toggle knob on touch screens to switch between light and dark themes. |
| Reduced Motion    | Disables the expanding circular wave and dampens lamp cord swing.                     |
| Page Weight       | Light (14.1 KB gzip)                                                                  |
| External Packages | None (React only)                                                                     |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/theme-toggle-redesign.json
```

No extra packages needed.

## Quick Usage

```tsx
import { ThemeToggleRedesign } from "@/components/theme-toggle-redesign";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <ThemeToggleRedesign />
    </section>
  );
}
```

## When to Use

**Good for:**

- Creative portfolios wanting a memorable light and dark mode switch
- Interactive hero or footer micro-moments with physical feedback
- Design showcases demonstrating Canvas physics and Web Audio clicks

**Not ideal for:**

- Compact navigation bars that only fit a 24px icon button
- Silent enterprise dashboards where playful sound effects are unwanted

## Settings (Props)

| Setting       | Required | Default  | Options         | What it does                                                       |
| ------------- | -------- | -------- | --------------- | ------------------------------------------------------------------ |
| `variant`     | No       | `"dial"` | dial, lamp      | Switch between the 3D push dial and the hanging physics lamp cord. |
| `enableAudio` | No       | `true`   | true, false     | Play synthesized mechanical click audio on engage and release.     |
| `dpr`         | No       | `2`      | `number`        | Maximum device pixel ratio for the lamp cord canvas, capped at 2.  |
| `className`   | No       | `""`     | `string`        | Extra CSS class applied to the outer container.                    |
| `style`       | No       | —        | `CSSProperties` | Inline styles applied to the outer container.                      |

## Good to Know

- Switch between the push button and hanging pull chain with variant="dial" or variant="lamp".
- Set enableAudio={false} to mute the synthesized mechanical click sound.
- The lamp cord loop automatically sleeps once the chain settles, so idle CPU usage drops to zero.

## Speed & Accessibility

| Check            | Details                                                                           |
| ---------------- | --------------------------------------------------------------------------------- |
| Page weight      | Light (14.1 KB gzip)                                                              |
| Off-screen pause | Yes, pauses automatically when scrolled away                                      |
| Phone load       | Light                                                                             |
| Reduced motion   | Disables the expanding circular wave and dampens lamp cord swing.                 |
| Keyboard         | Tab to the toggle button and press Enter or Space to switch themes.               |
| Screen reader    | Uses a semantic switch button with aria-checked state and clear accessible label. |

## How It Works

- In dial mode, clicking triggers a CSS clip-path circle expanding from the button's exact coordinates.
- In lamp mode, a 2D Canvas runs a 28-bead Verlet chain with gravity and relaxation constraints; pulling past the trigger threshold flips the theme and plays a short Web Audio click transient.

## Changelog

- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
