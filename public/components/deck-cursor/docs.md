<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Deck Cursor

> 2D card-deck cursor trail · Category: Interaction · Interaction: Cursor, Click · Added Jul 29, 2026 · Updated Dec 30, 2026

Move your cursor across the canvas to deal images along your path. Trailing images glide smoothly underneath the card ahead until the spread gathers into one clean stack and pulls back into your pointer.

## At a Glance

| Property          | Value                                                          |
| ----------------- | -------------------------------------------------------------- |
| Category          | Interaction                                                    |
| Interaction Type  | Cursor, Click                                                  |
| Layout Size       | Full-page overlay                                              |
| Touch Support     | Drag or tap on touch screens to deal images along your finger. |
| Reduced Motion    | Disables motion; images fade gently.                           |
| Page Weight       | Light (8.5 KB gzip)                                            |
| External Packages | None (React only)                                              |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/deck-cursor.json
```

No extra packages needed.

## Quick Usage

```tsx
import { DeckCursor } from "@/components/deck-cursor";

export default function Example() {
  return <DeckCursor />;
}
```

## When to Use

**Good for:**

- Editorial hero sections on clean white or dark canvases
- Portfolio pages needing lightweight cursor motion with zero dependencies
- Brand showcases where cards gather back instead of fading out

## Settings (Props)

| Setting         | Required | Default                                  | Options         | What it does                                                                    |
| --------------- | -------- | ---------------------------------------- | --------------- | ------------------------------------------------------------------------------- |
| `images`        | No       | —                                        | `string[]`      | Photo URLs dealt along the pointer path.                                        |
| `title`         | No       | `"Deck Cursor"`                          | `string`        | Centered display title shown on the stage.                                      |
| `subtitle`      | No       | `"Sweep across · Watch the deck square"` | `string`        | Quiet guidance line beneath the centered title.                                 |
| `theme`         | No       | `"light"`                                | light, dark     | Stage background theme (architectural white or deep dark).                      |
| `spawnDistance` | No       | `76`                                     | 32px to 160px   | Minimum pointer travel in pixels before dealing the next print.                 |
| `cardSize`      | No       | `205`                                    | 120px to 320px  | Base size in pixels of each dealt print.                                        |
| `dwellDuration` | No       | `0.42`                                   | `number`        | Seconds each print holds on the table before telescoping forward into the deck. |
| `recallSpeed`   | No       | `1.0`                                    | 0.5 to 1.8      | Multiplier for how briskly trailing prints reel back into the deck.             |
| `className`     | No       | `""`                                     | `string`        | Extra CSS class applied to the outer container.                                 |
| `style`         | No       | —                                        | `CSSProperties` | Inline styles applied to the outer container.                                   |

## Good to Know

- Zero external dependencies; runs on a lightweight pooled DOM layer.
- Keeps every image in its original aspect ratio with pre-decoded loading.
- Pauses automatically when idle, off screen, or on hidden tabs.

## Speed & Accessibility

| Check            | Details                                          |
| ---------------- | ------------------------------------------------ |
| Page weight      | Light (8.5 KB gzip)                              |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs) |
| Phone load       | Light                                            |
| Reduced motion   | Disables motion; images fade gently.             |
| Keyboard         | No keyboard traps.                               |
| Screen reader    | Hidden from screen readers.                      |

## How It Works

- A pooled DOM layer positions each card with GPU transforms and zero node allocation during motion.
- Trailing cards glide underneath the card ahead until the final card pulls smoothly back into the cursor.

## Changelog

- **Dec 30, 2026:** Rebuilt as Deck Cursor with card-deck recall, white or dark backgrounds, and zero dependencies.
- **Nov 29, 2026:** Added automatic idle sleep and responsive container sizing.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
