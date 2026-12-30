<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Void Cursor

> 3D depth cursor trail · Category: Interaction · Interaction: Cursor, Click · Added Aug 9, 2026 · Updated Dec 30, 2026

Move your cursor across the screen to reveal images along your path. Each image holds for a moment, then slips backward into dark 3D depth from the back of the line so the newest image always falls last.

## At a Glance

| Property          | Value                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Category          | Interaction                                                      |
| Interaction Type  | Cursor, Click                                                    |
| Layout Size       | Full-page overlay                                                |
| Touch Support     | Drag or tap on touch screens to reveal images along your finger. |
| Reduced Motion    | Disables depth motion; images fade gently.                       |
| Page Weight       | Heavy (7.9 KB gzip + three)                                      |
| External Packages | `three` (^0.168.0)                                               |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/void-cursor.json
```

| Package | Version    | Why it is needed                                            |
| ------- | ---------- | ----------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the pooled 3D images with smooth perspective depth. |

## Quick Usage

```tsx
import { VoidCursor } from "@/components/void-cursor";

export default function Example() {
  return <VoidCursor />;
}
```

## When to Use

**Good for:**

- Minimal portfolio heroes where cursor movement reveals work
- Studio landing pages pairing clean headlines with subtle 3D motion
- Visual archive screens that reward slow pointer exploration

## Settings (Props)

| Setting         | Required | Default                               | Options         | What it does                                                         |
| --------------- | -------- | ------------------------------------- | --------------- | -------------------------------------------------------------------- |
| `images`        | No       | —                                     | `string[]`      | Photo URLs rendered on spawned 3D prints.                            |
| `title`         | No       | `"Void Cursor"`                       | `string`        | Centered display title shown transparently behind the prints.        |
| `subtitle`      | No       | `"Move slowly · Let the frames fall"` | `string`        | Quiet guidance line beneath the centered title.                      |
| `theme`         | No       | `"dark"`                              | dark, light     | Stage background theme (dark void or architectural white).           |
| `spawnDistance` | No       | `52`                                  | 20px to 140px   | Distance in pixels between consecutive prints along the cursor path. |
| `cardSize`      | No       | `1.85`                                | 0.9 to 3.4      | World-space scale of each spawned print.                             |
| `fallSpeed`     | No       | `2.4`                                 | 0.6 to 5        | Speed at which prints plunge downward and into the 3D void.          |
| `lifespan`      | No       | `2.3`                                 | `number`        | Seconds each print remains visible while plunging into depth.        |
| `dpr`           | No       | `2`                                   | `number`        | Maximum device pixel ratio for the WebGL canvas, capped at 2.        |
| `className`     | No       | `""`                                  | `string`        | Extra CSS class applied to the outer container.                      |
| `style`         | No       | —                                     | `CSSProperties` | Inline styles applied to the outer container.                        |

## Good to Know

- Keeps every image in its original aspect ratio with no cropping.
- Pauses automatically when idle, off screen, or on hidden tabs.
- Supports dark and white backgrounds out of the box.

## Speed & Accessibility

| Check            | Details                                          |
| ---------------- | ------------------------------------------------ |
| Page weight      | Heavy (7.9 KB gzip + three)                      |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs) |
| Phone load       | Light                                            |
| Reduced motion   | Disables depth motion; images fade gently.       |
| Keyboard         | No keyboard traps.                               |
| Screen reader    | Hidden from screen readers.                      |

## How It Works

- A fixed Three.js plane pool renders preloaded images behind a locked straight-on camera.
- Cursor movement spawns the next image along the path, while the oldest image peels into depth first.

## Changelog

- **Dec 30, 2026:** Rebuilt as Void Cursor with a straight-on camera, tail-first depth fall, and dark or white backgrounds.
- **Nov 29, 2026:** Added reduced motion support and automatic idle cleanup.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
