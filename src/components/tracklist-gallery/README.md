<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Tracklist Gallery

> Radial vertical track dial with hover-focus artwork preview · Category: Gallery · Interaction: Scroll, Drag, Click · Added Aug 12, 2026 · Updated Dec 15, 2026

A minimal listening room pairing a center-top album cover with a tight bottom hemisphere of vertical radial track titles that dim the stage on hover, live-preview artwork, and crossfade audio without gaps.

## At a Glance

| Property          | Value                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| Category          | Gallery                                                                                                         |
| Interaction Type  | Scroll, Drag, Click                                                                                             |
| Layout Size       | Fits inside its container                                                                                       |
| Touch Support     | Drag horizontally across the hemisphere dial, tap any track on the arc to center it, or scrub the waveform bar. |
| Reduced Motion    | Instant track and cover swaps with no dial travel.                                                              |
| Page Weight       | Medium (24.2 KB gzip)                                                                                           |
| External Packages | `gsap` (^3.12.5)                                                                                                |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/tracklist-gallery.json
```

| Package | Version   | Why it is needed                                                                         |
| ------- | --------- | ---------------------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Drives smooth artwork and ambient light crossfades alongside per-track base tone shifts. |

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

- Record label and composer discography pages with live audio previews
- Soundtrack or podcast showcases pairing album sleeves with tactile chapter scrubbing
- Sound design portfolios letting visitors browse reels with zero audio gaps

**Not ideal for:**

- Silent image galleries that do not need audio playback
- Compact sidebar widgets where artwork and display track titles cannot breathe

## Settings (Props)

| Setting             | Required | Default | Options                                     | What it does                                                                            |
| ------------------- | -------- | ------- | ------------------------------------------- | --------------------------------------------------------------------------------------- |
| `tracks`            | No       | `[]`    | `TrackItem[]`                               | Track items with title, artist, cover image URL, and optional audio file URL.           |
| `scrubWeight`       | No       | `0.18`  | 0.08s to 0.4s                               | Dial damping time constant in seconds (higher feels heavier and silkier).               |
| `crossfadeDuration` | No       | `2.4`   | 0.8s to 4s                                  | Duration in seconds for the overlapping audio crossfade between tracks.                 |
| `fullTrack`         | No       | `false` | true, false                                 | Play the full song instead of auto-advancing after previewDuration.                     |
| `previewDuration`   | No       | `15`    | 10s to 25s                                  | Preview snippet length in seconds before auto-transitioning to the next track (10-25s). |
| `hapticTick`        | No       | `true`  | true, false                                 | Enables the synthesized mechanical detent click when crossing track boundaries.         |
| `onTrackChange`     | No       | —       | `(track: TrackItem, index: number) => void` | Called whenever the active playing track changes.                                       |
| `className`         | No       | `""`    | `string`                                    | Extra CSS class applied to the outer container.                                         |
| `style`             | No       | —       | `CSSProperties`                             | Inline styles applied to the outer container.                                           |

## Good to Know

- Uses a dual-deck equal-power crossfade engine so jumping between tracks blends smoothly with zero silence gap or blip.
- Audio unlocks automatically on the visitor's first pointer, wheel, or keyboard gesture per browser autoplay rules.
- Supports mouse wheel, pointer drag with flick inertia, click-to-jump, ArrowUp/ArrowDown, and Space to play or pause.

## Speed & Accessibility

| Check            | Details                                                  |
| ---------------- | -------------------------------------------------------- |
| Page weight      | Medium (24.2 KB gzip)                                    |
| Off-screen pause | Yes, pauses automatically when scrolled away             |
| Phone load       | Light                                                    |
| Reduced motion   | Instant track and cover swaps with no dial travel.       |
| Keyboard         | Arrows step tracks, Space plays/pauses, Tab focuses.     |
| Screen reader    | Semantic track dial with labeled Play, Volume, and Seek. |

## How It Works

- Wheel, horizontal drag, click, and arrow keys rotate a dormant frame-rate-independent hemisphere dial that positions track titles radially along a bottom arc.
- Crossing a track detent triggers a bandpass-filtered Web Audio click, fades the center-top artwork cleanly over the vibrant solid color shift, and blends Deck A and Deck B along a cos/sin equal-power curve.

## Changelog

- **Dec 15, 2026:** Rebuilt as a bottom hemisphere vertical track dial with hover-focus preview, reactive waveform scrubber, micro-fader volume, idle sanctuary mode, velocity-aware haptic ratchet, and gapless dual-deck crossfades.
- **Nov 30, 2026:** Extract hook, add rAF visibilitychange, ResizeObserver, responsive container artwork/titles.
- **Nov 27, 2026:** Made standalone by removing shared engine and hook imports.
