<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Orbital Atlas

> Asymmetric 3D photo globe with depth-faded armillary outlines and orbital select · Category: 3D · Interaction: Drag · Added Jul 29, 2026 · Updated Dec 14, 2026

Pairs a full unclipped 3D photo globe supported by razor-thin interior latitude and meridian outlines with an asymmetric editorial hero rail. Rotates smoothly along a tilted axis and responds to gimbal-lock-free trackball drag.

## At a Glance

| Property          | Value                                                                      |
| ----------------- | -------------------------------------------------------------------------- |
| Category          | 3D                                                                         |
| Interaction Type  | Drag                                                                       |
| Layout Size       | Fits inside its container                                                  |
| Touch Support     | Drag in any direction to spin the 3D photo globe smoothly.                 |
| Reduced Motion    | Stops automatic tilted-axis rotation while keeping direct drag responsive. |
| Page Weight       | Heavy (15.5 KB gzip + three)                                               |
| External Packages | `three` (^0.168.0)                                                         |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/3d-shatter-sphere.json
```

| Package | Version    | Why it is needed                                                                     |
| ------- | ---------- | ------------------------------------------------------------------------------------ |
| `three` | `^0.168.0` | Renders the 3D spherical photo shell, inner armillary outlines, and trackball orbit. |

## Quick Usage

```tsx
import { ShatterSphere } from "@/components/3d-shatter-sphere";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <ShatterSphere />
    </section>
  );
}
```

## When to Use

**Good for:**

- Agency and studio hero sections pairing editorial copy with a 3D archive
- Photography portfolios showcasing a large body of work in one interactive globe
- Editorial landing pages needing a clean asymmetric 3D centerpiece

**Not ideal for:**

- Catalogs where visitors need to read text labels on every individual tile
- Pages already running several concurrent WebGL scenes

## Settings (Props)

| Setting           | Required | Default           | Options                           | What it does                                                                                  |
| ----------------- | -------- | ----------------- | --------------------------------- | --------------------------------------------------------------------------------------------- |
| `variant`         | No       | `"atlas"`         | atlas, emoji                      | Visual mode: curved photography atlas with armillary outlines, or pure clustered emoji globe. |
| `images`          | No       | —                 | `(string \| AtlasItem)[]`         | Custom list of image URLs (or `{ src, title }` items) rendered on the globe.                  |
| `headline`        | No       | `"Orbital Atlas"` | `string`                          | Default display title shown when no photograph is selected.                                   |
| `domeRadius`      | No       | `520`             | 380px to 640px                    | Radius of the 3D photo sphere in world units.                                                 |
| `autoRotateSpeed` | No       | `0.05`            | 0 to 0.25                         | Gentle continuous tilted-axis rotation speed (radians/sec, 0 disables).                       |
| `dragSensitivity` | No       | `1`               | 0.4 to 1.6                        | Multiplier for pointer drag sensitivity.                                                      |
| `outlineOpacity`  | No       | `0.55`            | 0 to 1                            | Visibility of the inner armillary outlines in Photo Atlas mode (0 hides).                     |
| `emojiScale`      | No       | `1`               | 0.6 to 1.5                        | Size multiplier for the Apple smiley sprites in Emoji Cluster mode.                           |
| `dpr`             | No       | `2`               | `number`                          | Maximum device pixel ratio for the WebGL canvas, capped at 2.                                 |
| `className`       | No       | `""`              | `string`                          | Extra CSS class applied to the outer container.                                               |
| `style`           | No       | —                 | `CSSProperties`                   | Inline styles applied to the outer container.                                                 |
| `onSelectIndex`   | No       | —                 | `(index: number \| null) => void` | Callback fired when a visitor selects or deselects a photograph on the globe.                 |

## Good to Know

- Customize the left editorial title with the headline prop, or pass an empty string to render the globe alone.
- Images render in untouched SRGB without color filters, frames, or borders.
- Drag in any direction for smooth quaternion trackball inertia with zero gimbal lock.

## Speed & Accessibility

| Check            | Details                                                                     |
| ---------------- | --------------------------------------------------------------------------- |
| Page weight      | Heavy (15.5 KB gzip + three)                                                |
| Off-screen pause | Yes, pauses automatically when scrolled away                                |
| Phone load       | Medium                                                                      |
| Reduced motion   | Stops automatic tilted-axis rotation while keeping direct drag responsive.  |
| Keyboard         | Decorative 3D hero canvas; pair with semantic navigation links on the page. |
| Screen reader    | Includes semantic heading on the editorial rail.                            |

## How It Works

- Shared per-band spherical patch geometries distribute 72 curved photographs across seven latitude bands with uniform margins, supported by a single-draw-call LineSegments armillary wireframe.
- World-space quaternion slerp drives both the tilted-axis idle spin and damped trackball drag inside a dormant requestAnimationFrame loop.

## Changelog

- **Dec 14, 2026:** Reworked into an asymmetric editorial hero with full unclipped 76-tile sphere, inner armillary outlines, and tilted quaternion trackball drag.
- **Nov 29, 2026:** Extract webgl hook, visibilitychange pause, ResizeObserver, fix mesh leak, loseContext.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
