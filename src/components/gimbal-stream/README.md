<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Gimbal Stream

> 3D orbital card carousel · Category: 3D · Interaction: Scroll, Drag, Hover · Added Aug 22, 2026 · Updated Nov 30, 2026

Cards circle a glossy center sphere in tilted rings, like planets. Visitors scroll or swipe to spin the rings and hover any card to read its title.

## At a Glance

| Property          | Value                                                      |
| ----------------- | ---------------------------------------------------------- |
| Category          | 3D                                                         |
| Interaction Type  | Scroll, Drag, Hover                                        |
| Layout Size       | Fills screen (100vh)                                       |
| Touch Support     | Swipe vertically to spin the rings and glide through cards |
| Reduced Motion    | Stops idle ring drift while keeping scroll control active  |
| Page Weight       | Heavy (12.8 KB gzip + three)                               |
| External Packages | `three` (^0.168.0)                                         |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/gimbal-stream.json
```

| Package | Version    | Why it is needed                                 |
| ------- | ---------- | ------------------------------------------------ |
| `three` | `^0.168.0` | Draws and animates the 3D rings and curved cards |

## Quick Usage

```tsx
import { GimbalStream } from "@/components/gimbal-stream";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <GimbalStream />
    </section>
  );
}
```

## When to Use

**Good for:**

- Agency home pages highlighting 10 to 24 featured projects
- Festival or event lineups visitors can spin through
- Product showcases grouping items around one core theme

**Not ideal for:**

- Text-heavy articles where visitors need to read paragraphs
- Lists with tiny mobile cards or dense copy

## Settings (Props)

| Setting              | Required | Default  | Options          | What it does                                       |
| -------------------- | -------- | -------- | ---------------- | -------------------------------------------------- |
| `gridVariant`        | No       | `"plus"` | plus, ghost, hex | Background grid pattern drawn behind the rings.    |
| `autoRotateSpeed`    | No       | `0.1`    | 0 to 0.5         | How fast the rings drift on their own when idle.   |
| `scrollSpeed`        | No       | `0.0045` | 0.001 to 0.02    | How quickly scrolling spins the card rings.        |
| `cardBendMultiplier` | No       | `6.5`    | 0 to 15          | How strongly cards bend along each circular ring.  |
| `glowIntensity`      | No       | `3.2`    | 0.5 to 6         | Brightness of the central chrome sphere glow.      |
| `waveBrightness`     | No       | `1.0`    | 0.3 to 2.5       | Brightness of the subtle background wave lighting. |
| `waveSpeed`          | No       | `1.0`    | 0.2 to 3.5       | Speed of the background wave motion.               |
| `dpr`                | No       | `2`      | `number`         | Pixel density cap for canvas rendering (1 to 2).   |
| `className`          | No       | `""`     | `string`         | Extra CSS class added to the outer wrapper.        |
| `style`              | No       | —        | `CSSProperties`  | Inline styles added to the outer wrapper.          |

## Good to Know

- Place it inside a box with an explicit height (like 100vh), or nothing will appear.
- Keep card images compressed (.webp under 200 KB) so spinning stays smooth on phones.

## Speed & Accessibility

| Check            | Details                                                    |
| ---------------- | ---------------------------------------------------------- |
| Page weight      | Heavy (12.8 KB gzip + three)                               |
| Off-screen pause | Yes, pauses automatically when scrolled away               |
| Phone load       | Heavy                                                      |
| Reduced motion   | Stops idle ring drift while keeping scroll control active  |
| Keyboard         | Not supported yet                                          |
| Screen reader    | Announces section labels; 3D canvas visuals are decorative |

## How It Works

- Bends flat card meshes along each ring radius inside a lightweight vertex shader.
- Applies exponential frame-rate-independent damping to wheel and touch drag velocity.
- Pauses the WebGL render loop automatically when scrolled away or when the tab is hidden.

## Changelog

- **Nov 30, 2026:** Paused background animation when switching browser tabs and smoothed container resizing.
- **Nov 27, 2026:** Removed shared site helpers so the component copies cleanly into any React app.
