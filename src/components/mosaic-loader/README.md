<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Mosaic Loader

> Fullscreen photo preloader with odometer counter · Category: Interaction · Interaction: Cursor, Click · Added Sep 1, 2026 · Updated Nov 27, 2026

A fullscreen intro loader that shuffles 18 scattered photo cards around a rolling digit counter. When progress hits 100%, the cards pull into the center and lift away to reveal your page.

## At a Glance

| Property          | Value                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| Category          | Interaction                                                                  |
| Interaction Type  | Cursor, Click                                                                |
| Layout Size       | Fills screen (100vh)                                                         |
| Touch Support     | Tap the screen to trigger or replay the mosaic reveal on phones and tablets. |
| Reduced Motion    | Skips shuffling and implosion to finish cleanly in the revealed state.       |
| Page Weight       | Light (7.1 KB gzip)                                                          |
| External Packages | None (React only)                                                            |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/mosaic-loader.json
```

No extra packages needed.

## Quick Usage

```tsx
import { MosaicLoader } from "@/components/mosaic-loader";

export default function Example() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <MosaicLoader />
    </section>
  );
}
```

## When to Use

**Good for:**

- Brand launches and campaign homepages needing a bold opening beat
- Creative studio portfolios introducing visual work before the hero
- Exhibition sites where a short timed prelude sets the mood

**Not ideal for:**

- Repeat-visit web apps or dashboards where preloaders slow users down
- Small inline cards or narrow sidebar containers

## Settings (Props)

| Setting      | Required | Default          | Options           | What it does                                                                      |
| ------------ | -------- | ---------------- | ----------------- | --------------------------------------------------------------------------------- |
| `images`     | No       | `DEFAULT_IMAGES` | `string[]`        | Image URLs shuffled across the 18 scattered loader cards.                         |
| `duration`   | No       | `6200`           | 3000ms to 10000ms | Total length of the loading sequence in milliseconds before the implosion reveal. |
| `startDelay` | No       | `800`            | 200ms to 2000ms   | Delay in milliseconds before the cards and counter start animating.               |
| `onComplete` | No       | —                | `() => void`      | Callback fired once the full loading and reveal sequence finishes.                |
| `showReplay` | No       | `true`           | `boolean`         | Show the replay button after the loader completes.                                |
| `className`  | No       | `""`             | `string`          | Extra CSS class applied to the outer container.                                   |
| `style`      | No       | —                | `CSSProperties`   | Inline styles applied to the outer container.                                     |

## Good to Know

- Use onComplete to unmount the loader or trigger your page entrance once the curtain finishes.
- Set showReplay={false} in production so visitors do not see the demo replay button.
- Zero external dependencies; runs on plain React, CSS transforms, and requestAnimationFrame.

## Speed & Accessibility

| Check            | Details                                                                            |
| ---------------- | ---------------------------------------------------------------------------------- |
| Page weight      | Light (7.1 KB gzip)                                                                |
| Off-screen pause | Yes, pauses automatically when scrolled away                                       |
| Phone load       | Light                                                                              |
| Reduced motion   | Skips shuffling and implosion to finish cleanly in the revealed state.             |
| Keyboard         | Overlay does not trap keyboard focus once dismissed.                               |
| Screen reader    | Visual intro loader; provide a skip or reduced-motion fallback for screen readers. |

## How It Works

- Eighteen positioned card slots spawn on a staggered schedule and cycle through your image list while a requestAnimationFrame loop eases progress from 0 to 100 and translates vertical odometer digit strips.
- Moving the pointer adds smooth depth parallax; at completion, cards collapse to center and trigger onComplete.

## Changelog

- **Nov 27, 2026:** Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.
