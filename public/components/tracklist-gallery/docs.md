<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Tracklist Gallery

> Scrollable audio index with artwork crossfades · Category: Gallery · Interaction: Scroll, Click · Added Aug 12, 2026 · Updated Nov 30, 2026

An interactive tracklist that pairs vertical scrolling and track clicks with smooth album cover crossfades, live audio playback, subtle click ticks, and per-track background color shifts.

## At a Glance

| Property          | Value                                                                            |
| ----------------- | -------------------------------------------------------------------------------- |
| Category          | Gallery                                                                          |
| Interaction Type  | Scroll, Click                                                                    |
| Layout Size       | Fits inside its container                                                        |
| Touch Support     | Swipe vertically to scrub through tracks and tap any row to highlight its cover. |
| Reduced Motion    | Reduces scroll inertia and shortens artwork transition timing.                   |
| Page Weight       | Medium (6.8 KB gzip)                                                             |
| External Packages | `gsap` (^3.12.5)                                                                 |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/tracklist-gallery.json
```

| Package | Version   | Why it is needed                                                                  |
| ------- | --------- | --------------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Handles artwork crossfades, track title transitions, and background color shifts. |

## Quick Usage

```tsx
import { TracklistGallery } from "@/components/tracklist-gallery";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <TracklistGallery />
    </section>
  );
}
```

## When to Use

**Good for:**

- Record label and artist discography pages with audio previews
- Podcast or soundtrack showcases pairing artwork with chapter scrubbing
- Sound design portfolios letting visitors scroll through audio reels

**Not ideal for:**

- Silent image galleries that do not need an audio player
- Tiny embeds where side-by-side artwork and large track titles cannot breathe

## Settings (Props)

| Setting              | Required | Default | Options         | What it does                                                                  |
| -------------------- | -------- | ------- | --------------- | ----------------------------------------------------------------------------- |
| `className`          | No       | `""`    | `string`        | Extra CSS class applied to the outer container.                               |
| `style`              | No       | —       | `CSSProperties` | Inline styles applied to the outer container.                                 |
| `tracks`             | No       | `[]`    | `TrackItem[]`   | Track items with title, artist, cover image URL, and optional audio file URL. |
| `scrubSmoothness`    | No       | `0.8`   | 0.1s to 2s      | Scroll inertia smoothing duration in seconds.                                 |
| `titleSize`          | No       | `72`    | 36px to 120px   | Font size in pixels for the active track title.                               |
| `artworkCrossfade`   | No       | `0.5`   | 0.1s to 1.5s    | Crossfade duration in seconds between album covers.                           |
| `itemScrollDistance` | No       | `400`   | 200px to 800px  | Virtual scroll distance in pixels required to advance one track.              |

## Good to Know

- Audio playback starts after the visitor's first click, tap, or keypress per browser autoplay rules.
- Clicking any track jumps straight to it, and clicking the progress bar seeks within the current song.
- Give the wrapper an explicit height such as h-screen so internal scroll scrubbing works cleanly.

## Speed & Accessibility

| Check            | Details                                                         |
| ---------------- | --------------------------------------------------------------- |
| Page weight      | Medium (6.8 KB gzip)                                            |
| Off-screen pause | Yes, pauses automatically when scrolled away                    |
| Phone load       | Light                                                           |
| Reduced motion   | Reduces scroll inertia and shortens artwork transition timing.  |
| Keyboard         | Standard page scrolling with Tab-focusable track rows.          |
| Screen reader    | Track titles, artists, and durations stay in readable DOM rows. |

## How It Works

- Wheel and touch events accumulate a virtual scroll position that eases smoothly toward the active track index.
- Crossing a track boundary triggers a short synthesized Web Audio tick, crossfades the album artwork with GSAP, shifts the background color to match the track palette, and cues the matching audio file.

## Changelog

- **Nov 30, 2026:** Extract hook, add rAF visibilitychange, ResizeObserver, responsive container artwork/titles.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
