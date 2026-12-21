<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Sphere Gallery

> 3D interior photo sphere · Category: 3D · Interaction: Drag, Click, Hover · Added Jul 29, 2026 · Updated Dec 21, 2026

An interactive dark 3D sphere of curved photos that visitors drag to orbit and explore from the inside. Hover cards to highlight them, click any photo to bring it forward in full focus, and step through neighbors with the arrows.

## At a Glance

| Property          | Value                                                                       |
| ----------------- | --------------------------------------------------------------------------- |
| Category          | 3D                                                                          |
| Interaction Type  | Drag, Click, Hover                                                          |
| Layout Size       | Fits inside its container                                                   |
| Touch Support     | Drag to spin the sphere. Tap any photo to open it, or tap outside to close. |
| Reduced Motion    | Skips entry motion and opens photos immediately.                            |
| Page Weight       | Heavy (19.1 KB gzip + three)                                                |
| External Packages | `three` (^0.168.0)                                                          |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/sphere-gallery.json
```

| Package | Version    | Why it is needed                                  |
| ------- | ---------- | ------------------------------------------------- |
| `three` | `^0.168.0` | Renders the 3D photo sphere and edge lens effect. |

## Quick Usage

```tsx
import { SphereGallery } from "@/components/sphere-gallery";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <SphereGallery />
    </section>
  );
}
```

## When to Use

**Good for:**

- Portfolio or studio heroes showcasing 12 to 24 visual works
- Photography archives where every image keeps its original shape
- Full-height gallery sections with interactive drag and focus

**Not ideal for:**

- Text-heavy catalogs, product cards, or comparison tables
- Pages already running several WebGL canvases at once

## Settings (Props)

| Setting            | Required | Default            | Options                           | What it does                                                    |
| ------------------ | -------- | ------------------ | --------------------------------- | --------------------------------------------------------------- |
| `images`           | No       | —                  | `(string \| SphereGalleryItem)[]` | Image URLs or `{ src, title }` items shown on the sphere.       |
| `headline`         | No       | `"Sphere Gallery"` | `string`                          | Centered title shown inside the sphere (empty string hides it). |
| `lensBlur`         | No       | `0.85`             | 0 to 1.25                         | Strength of the curved edge lens blur (0 disables).             |
| `dragSensitivity`  | No       | `1`                | 0.4 to 1.8                        | Pointer drag sensitivity multiplier.                            |
| `parallaxStrength` | No       | `1`                | 0 to 1.8                          | Pointer hover parallax strength multiplier.                     |
| `autoRotateSpeed`  | No       | `0.016`            | 0 to 0.08                         | Gentle idle spin speed in radians per second (0 disables).      |
| `dpr`              | No       | `2`                | `number`                          | Maximum canvas pixel ratio, capped at 2.                        |
| `className`        | No       | `""`               | `string`                          | Extra CSS class applied to the outer wrapper.                   |
| `style`            | No       | —                  | `CSSProperties`                   | Inline styles applied to the outer wrapper.                     |
| `onSelectIndex`    | No       | —                  | `(index: number \| null) => void` | Called when a photo is selected or closed.                      |
| `onReady`          | No       | —                  | `() => void`                      | Called once WebGL shaders and textures are ready.               |

## Good to Know

- Give the parent container an explicit height such as 100vh.
- Photos render in their native aspect ratio without cropping.
- Pauses rendering automatically when scrolled off screen or on hidden tabs.

## Speed & Accessibility

| Check            | Details                                          |
| ---------------- | ------------------------------------------------ |
| Page weight      | Heavy (19.1 KB gzip + three)                     |
| Off-screen pause | Yes, pauses automatically when scrolled away     |
| Phone load       | Medium                                           |
| Reduced motion   | Skips entry motion and opens photos immediately. |
| Keyboard         | Arrow keys step through photos; Escape closes.   |
| Screen reader    | Announces the title and labels arrow buttons.    |

## How It Works

- Places 72 curved cards around a Three.js sphere and fits each image to its natural aspect ratio inside the shader.
- Renders the sphere through a spiral edge-blur pass that pulls inward on click while the selected plate unbends flat.

## Changelog

- **Dec 21, 2026:** Renamed to Sphere Gallery with native-aspect cards, spiral edge optics, in-sphere focus, and four live sliders.
- **Nov 29, 2026:** Paused off-screen rendering, added smooth resize handling, and cleaned up GPU memory.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
