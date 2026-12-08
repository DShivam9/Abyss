<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# 3d Shatter Sphere

> Draggable 3D photo sphere that shatters on click · Category: 3D · Interaction: Drag, Cursor · Added Jul 29, 2026 · Updated Nov 29, 2026

Arranges image tiles around a 3D sphere or cube shell. Drag to spin the structure with smooth momentum, hover to nudge nearby tiles, and click to blast the panels outward before they reassemble.

## At a Glance

| Property          | Value                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------- |
| Category          | 3D                                                                                           |
| Interaction Type  | Drag, Cursor                                                                                 |
| Layout Size       | Fits inside its container                                                                    |
| Touch Support     | Touch and drag across the sphere to shatter and scatter shards; works on phones and tablets. |
| Reduced Motion    | Stops automatic idle spinning and softens radial shatter displacement.                       |
| Page Weight       | Heavy (8.5 KB gzip + three)                                                                  |
| External Packages | `three` (^0.168.0)                                                                           |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/3d-shatter-sphere.json
```

| Package | Version    | Why it is needed                                                          |
| ------- | ---------- | ------------------------------------------------------------------------- |
| `three` | `^0.168.0` | Renders the 3D WebGL tile shell, perspective camera, and shatter physics. |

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

- Agency hero sections showcasing a globe of client work
- Product pages needing an interactive 360-degree exploded view
- Creative studio galleries with tactile drag-and-shatter play

**Not ideal for:**

- Catalogs where visitors need to read text labels on every tile
- Low-power pages that already run multiple WebGL canvases

## Settings (Props)

| Setting                 | Required | Default    | Options                     | What it does                                                                  |
| ----------------------- | -------- | ---------- | --------------------------- | ----------------------------------------------------------------------------- |
| `className`             | No       | `""`       | `string`                    | Extra CSS class applied to the outer container.                               |
| `style`                 | No       | `{}`       | `CSSProperties`             | Inline styles applied to the outer container.                                 |
| `dpr`                   | No       | `2`        | `number`                    | Maximum device pixel ratio for the WebGL canvas, capped at 2.                 |
| `sphereRadius`          | No       | `420`      | 200px to 650px              | Base radius of the 3D shell in pixels.                                        |
| `shatterForce`          | No       | `1.8`      | 0.5 to 3.5                  | Outward impulse strength when clicking to shatter the shell.                  |
| `cardScale`             | No       | `1.05`     | 0.5 to 2                    | Size multiplier for each individual image tile.                               |
| `autoRotateSpeed`       | No       | `0.18`     | 0 to 2.5                    | Continuous idle spin velocity of the 3D shell.                                |
| `itemCount`             | No       | `42`       | 20 to 60                    | Total number of image tiles placed on the sphere shell.                       |
| `shapeMode`             | No       | `"sphere"` | sphere, cuboid, cuboid-grid | 3D shell arrangement preset.                                                  |
| `showCenterText`        | No       | `true`     | `boolean`                   | Show the default centered headline overlay inside the stage.                  |
| `autoShatterDelay`      | No       | `0`        | `number`                    | Optional delay in milliseconds to auto-shatter once after mount (0 disables). |
| `disableRebuildOnClick` | No       | `false`    | `boolean`                   | Keep tiles shattered after clicking instead of toggling reassembly.           |

## Good to Know

- Switch shell geometry with shapeMode="sphere", "cuboid", or "cuboid-grid".
- Set showCenterText={false} to hide the default centered overlay headline.
- Short clicks trigger shatter and reassemble, while dragging rotates the 3D shell smoothly.

## Speed & Accessibility

| Check            | Details                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| Page weight      | Heavy (8.5 KB gzip + three)                                                  |
| Off-screen pause | Yes, pauses automatically when scrolled away                                 |
| Phone load       | Medium                                                                       |
| Reduced motion   | Stops automatic idle spinning and softens radial shatter displacement.       |
| Keyboard         | Decorative pointer canvas; no keyboard controls required.                    |
| Screen reader    | Decorative 3D canvas; add an accessible heading or summary beside the stage. |

## How It Works

- Three.js distributes image planes across a Fibonacci spiral sphere or cube grid.
- Pointer drag updates rotational velocity with friction damping, proximity checks push hovered tiles gently outward, and a click applies radial explosion velocities along each tile's surface normal before spring math pulls them back.

## Changelog

- **Nov 29, 2026:** Extract webgl hook, visibilitychange pause, ResizeObserver, fix mesh leak, loseContext.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
