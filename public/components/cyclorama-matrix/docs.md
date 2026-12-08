<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Cyclorama Matrix

> 3D curved pan grid · Category: 3D · Interaction: Drag, Hover, Click · Added Sep 16, 2026 · Updated Nov 29, 2026

A curved 3D wall of photo and video cards that wraps around the screen. Visitors drag in any direction to pan smoothly and click any card to open it.

## At a Glance

| Property          | Value                                                          |
| ----------------- | -------------------------------------------------------------- |
| Category          | 3D                                                             |
| Interaction Type  | Drag, Hover, Click                                             |
| Layout Size       | Fills screen (100vh)                                           |
| Touch Support     | Drag in any direction with one finger; tap a card to select it |
| Reduced Motion    | Reduces camera pullback and keeps card motion gentle           |
| Page Weight       | Heavy (11.2 KB gzip + three)                                   |
| External Packages | `three` (^0.168.0)                                             |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/cyclorama-matrix.json
```

| Package | Version    | Why it is needed                                             |
| ------- | ---------- | ------------------------------------------------------------ |
| `three` | `^0.168.0` | Draws the curved 3D card wall and handles smooth camera zoom |

## Quick Usage

```tsx
import { CycloramaMatrix } from "@/components/cyclorama-matrix";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <CycloramaMatrix />
    </section>
  );
}
```

## When to Use

**Good for:**

- Studio archives displaying dozens of client projects at once
- Film or photography catalogs visitors can pan freely
- Music releases combining album art and short looping clips

**Not ideal for:**

- Long-form reading layouts or text-first landing pages
- Small inline widgets without full-screen breathing room

## Settings (Props)

| Setting       | Required | Default              | Options                                        | What it does                                                 |
| ------------- | -------- | -------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| `media`       | No       | `DEFAULT_MEDIA_DEF`  | `MediaDef[]`                                   | Image and video items displayed across the curved grid.      |
| `metadata`    | No       | `DEFAULT_ASSET_META` | `AssetMetadata[]`                              | Titles and labels paired with each media item.               |
| `radiusX`     | No       | `14.0`               | 8 to 24                                        | Horizontal curve radius wrapping the wall around the viewer. |
| `radiusY`     | No       | `7.0`                | 4 to 14                                        | Vertical curve radius bending top and bottom rows inward.    |
| `baseCamZ`    | No       | `11.2`               | `number`                                       | Resting camera distance from the curved wall.                |
| `zoomCamZ`    | No       | `14.2`               | `number`                                       | Pulled-back camera distance while dragging.                  |
| `friction`    | No       | `4.8`                | 1 to 10                                        | How quickly drag momentum slows to a stop.                   |
| `dpr`         | No       | `2`                  | `number`                                       | Pixel density cap for canvas rendering (1 to 2).             |
| `className`   | No       | `""`                 | `string`                                       | Extra CSS class added to the outer wrapper.                  |
| `style`       | No       | —                    | `CSSProperties`                                | Inline styles added to the outer wrapper.                    |
| `onCardClick` | No       | —                    | `(index: number, meta: AssetMetadata) => void` | Callback fired when a visitor clicks a card.                 |

## Good to Know

- Place it inside a full-height box (like 100vh), or the canvas will stay invisible.
- Keep video clips muted and compressed so dragging stays smooth on phones.

## Speed & Accessibility

| Check            | Details                                                               |
| ---------------- | --------------------------------------------------------------------- |
| Page weight      | Heavy (11.2 KB gzip + three)                                          |
| Off-screen pause | Yes, pauses automatically when scrolled away                          |
| Phone load       | Heavy                                                                 |
| Reduced motion   | Reduces camera pullback and keeps card motion gentle                  |
| Keyboard         | Not supported yet                                                     |
| Screen reader    | Canvas visuals are decorative; pass onCardClick for accessible modals |

## How It Works

- Curves 32x32 card plane meshes along dual X and Y radii inside a vertex shader.
- Wraps cards infinitely in both axes using modulo coordinates so the grid never ends.
- Pulls the camera back with spring damping during drag and settles smoothly on release.

## Changelog

- **Nov 29, 2026:** Paused videos and rendering on hidden tabs and improved container resize handling.
- **Nov 27, 2026:** Removed shared site helpers so the component copies cleanly into any React app.
