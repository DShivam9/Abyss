<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Horizon Loader

> Minimal travelling-counter preloader with three hero reveals · Category: Preloaders · Added Sep 1, 2026 · Updated Dec 28, 2026

A restrained fullscreen preloader where a bold travelling counter glides across a pure dark stage (00 to 100), then unveils a full-bleed hero photograph through three switchable 2D reveals: Arc, Split, or Strips.

## At a Glance

| Property          | Value                                                             |
| ----------------- | ----------------------------------------------------------------- |
| Category          | Preloaders                                                        |
| Layout Size       | Fills screen (100vh)                                              |
| Touch Support     | Tap Replay or switch reveal variants on the hero section to loop. |
| Reduced Motion    | Skips intro and shows hero immediately                            |
| Page Weight       | Medium (15.1 KB gzip)                                             |
| External Packages | `gsap` (^3.12.5)                                                  |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/horizon-loader.json
```

| Package | Version   | Why it is needed                                                                           |
| ------- | --------- | ------------------------------------------------------------------------------------------ |
| `gsap`  | `^3.12.5` | Drives the Arc, Split, and Strips reveal timelines plus the odometer and word transitions. |

## Quick Usage

```tsx
import { HorizonLoader } from "@/components/horizon-loader";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <HorizonLoader />
    </section>
  );
}
```

## When to Use

**Good for:**

- Editorial studio homepages unveiling a full-bleed hero photograph with sculptural 2D motion
- Brand launches and campaign reveals pairing real loading progress with minimal typography
- Portfolio intros that loop cleanly on replay without a hard reset

## Settings (Props)

| Setting            | Required | Default           | Options                | What it does                                                                              |
| ------------------ | -------- | ----------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| `images`           | No       | —                 | `string[]`             | Optional fallback image list; uses the first image when imageSrc is omitted.              |
| `title`            | No       | `DEFAULT_TITLE`   | `string`               | Centered display heading shown once the hero photograph is unveiled.                      |
| `phrases`          | No       | `DEFAULT_PHRASES` | `readonly string[]`    | Five staged center phrases displayed at 00, 25, 50, 75, and 100 during the load sequence. |
| `children`         | No       | —                 | `ReactNode`            | Optional custom hero content replacing the default centered title and replay control.     |
| `variant`          | No       | `"silk"`          | `HorizonLoaderVariant` | Reveal style at 100: Arc ("silk"), Split ("velvet"), or Strips ("loom").                  |
| `progress`         | No       | —                 | `number`               | Optional external loading progress from 0 to 100. Omit to run the staged sequence.        |
| `duration`         | No       | `6400`            | 3600ms to 10000ms      | Total length of the staged loading sequence in milliseconds before the reveal.            |
| `rollDuration`     | No       | `1080`            | 500ms to 1600ms        | Duration of each odometer roll and horizontal glide step in milliseconds.                 |
| `revealDuration`   | No       | `1200`            | 600ms to 1800ms        | Duration of the final hero reveal transition at 100 in milliseconds.                      |
| `showProgressLine` | No       | `true`            | true, false            | Show the hairline progress line extending with the front edge of the counter.             |
| `startDelay`       | No       | `580`             | `number`               | Delay in milliseconds before the first counter jump begins.                               |
| `onComplete`       | No       | —                 | `() => void`           | Callback fired once the counter reaches 100 and the reveal begins.                        |
| `showReplay`       | No       | `true`            | `boolean`              | Show the replay button and variant selector on the revealed hero.                         |
| `className`        | No       | `""`              | `string`               | Extra CSS class applied to the outer container.                                           |
| `style`            | No       | —                 | `CSSProperties`        | Inline styles applied to the outer container.                                             |

## Good to Know

- Switch between Arc, Split, and Strips via the variant prop or inline selector, each paired with its own hero photograph.
- Pass imageSrc to supply your own full-bleed hero photograph and phrases, children, or title to customize the copy.
- Pass an optional progress number (0 to 100) to drive the counter and reveal from real loading state.

## Speed & Accessibility

| Check            | Details                                             |
| ---------------- | --------------------------------------------------- |
| Page weight      | Medium (15.1 KB gzip)                               |
| Off-screen pause | Automatic (pauses off-screen and on hidden tabs)    |
| Phone load       | Light                                               |
| Reduced motion   | Skips intro and shows hero immediately              |
| Keyboard         | Replay and variant tabs are keyboard focusable      |
| Screen reader    | Decorative intro with labeled progress and controls |

## How It Works

- A bold travelling odometer rolls smoothly across the bottom edge through four quarter checkpoints (25, 50, 75, 100) paired with a leading-edge progress line and word-by-word center typography.
- At 100, the active variant unveils the full-bleed hero in one continuous sweep via a feathered sunlit bell-arch lift, an independent dual-layer waisted split, or nine harmonic split-blade columns parting top-up and bottom-down.

## Changelog

- **Dec 28, 2026:** Rebuilt as Horizon Loader with a travelling counter, leading progress line, word-by-word intro copy, and three hero reveals (Arc, Split, Strips).
- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
