<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Logo Folio

> Interactive 3D mark fan · Category: Interaction · Interaction: Drag, Click, Hover · Added Nov 27, 2026 · Updated Nov 30, 2026

Floating brand marks fan out across the screen with soft spring physics. Visitors toss the row, click any mark to focus it, and drag sideways to spin it in 3D.

## At a Glance

| Property          | Value                                                           |
| ----------------- | --------------------------------------------------------------- |
| Category          | Interaction                                                     |
| Interaction Type  | Drag, Click, Hover                                              |
| Layout Size       | Fits inside its container                                       |
| Touch Support     | Swipe horizontally to toss marks; tap to focus and drag to spin |
| Reduced Motion    | Disables floating idle drift while keeping tap focus active     |
| Page Weight       | Medium (16.4 KB gzip)                                           |
| External Packages | `framer-motion` (^11.5.4)                                       |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/logo-folio.json
```

| Package         | Version   | Why it is needed                                        |
| --------------- | --------- | ------------------------------------------------------- |
| `framer-motion` | `^11.5.4` | Drives the spring toss, focus zoom, and 3D spin physics |

## Quick Usage

```tsx
import { LogoFolio } from "@/components/logo-folio";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <LogoFolio />
    </section>
  );
}
```

## When to Use

**Good for:**

- Design studios presenting brand marks or identity studies
- Product pages highlighting 5 to 9 core emblems or badges
- Portfolios pairing tactile inspection with a short detail card

**Not ideal for:**

- Large logo walls with more than 12 items
- Text-heavy feature tables or dense comparison grids

## Settings (Props)

| Setting        | Required | Default                  | Options                                | What it does                                                      |
| -------------- | -------- | ------------------------ | -------------------------------------- | ----------------------------------------------------------------- |
| `items`        | No       | `DEFAULT_SHOWCASE_ITEMS` | `ShowcaseItem[]`                       | Marks displayed in the fan (title, image, accent color, summary). |
| `sound`        | No       | `true`                   | `boolean`                              | Plays subtle click and spin audio feedback when true.             |
| `onSelectItem` | No       | —                        | `(item: ShowcaseItem \| null) => void` | Callback fired when a mark is focused or closed.                  |
| `className`    | No       | `""`                     | `string`                               | Extra CSS class added to the outer wrapper.                       |
| `style`        | No       | —                        | `CSSProperties`                        | Inline styles added to the outer wrapper.                         |
| `dpr`          | No       | `2`                      | `number`                               | Pixel density cap for the card plate canvas (1 to 2).             |

## Good to Know

- Give the parent box at least 480px of height so focused marks and detail cards fit comfortably.
- Use crisp SVGs or transparent PNGs for each mark so 3D zoom stays razor sharp.

## Speed & Accessibility

| Check            | Details                                                     |
| ---------------- | ----------------------------------------------------------- |
| Page weight      | Medium (16.4 KB gzip)                                       |
| Off-screen pause | Yes, pauses automatically when scrolled away                |
| Phone load       | Medium                                                      |
| Reduced motion   | Disables floating idle drift while keeping tap focus active |
| Keyboard         | Supports Tab focus, Enter to inspect, and Escape to close   |
| Screen reader    | Announces each mark title, summary, and focus state         |

## How It Works

- Separates entrance, focus, drag, hover, spin, and idle transforms onto isolated layers.
- Renders supersampled SVGs so zoomed marks stay sharp without GPU upscaling blur.
- Pauses idle motion and plate canvas rendering automatically when the tab is hidden.

## Changelog

- **Nov 30, 2026:** Paused background animation on hidden tabs and improved responsive container sizing.
- **Nov 27, 2026:** Removed shared site helpers so the component copies cleanly into any React app.
