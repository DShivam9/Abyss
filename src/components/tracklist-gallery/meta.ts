import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "73",
  slug: "tracklist-gallery",
  name: "TracklistGallery",
  label: "Tracklist Gallery",
  subtitle: "Radial vertical track dial with hover-focus artwork preview",
  intro:
    "A minimal listening room pairing a center-top album cover with a tight bottom hemisphere of vertical radial track titles that dim the stage on hover, live-preview artwork, and crossfade audio without gaps.",

  category: "gallery",
  interactions: ["scroll", "drag", "click"],
  type: "section",
  sizing: "contained",
  touch:
    "Drag horizontally across the hemisphere dial, tap any track on the arc to center it, or scrub the waveform bar.",
  tags: ["Gallery", "Audio", "Tracklist", "Scroll", "GSAP"],
  previewType: "gallery",
  bgColor: "#0d3354",
  filename: "components/tracklist-gallery/hero.webp",

  goodFor: [
    "Record label and composer discography pages with live audio previews",
    "Soundtrack or podcast showcases pairing album sleeves with tactile chapter scrubbing",
    "Sound design portfolios letting visitors browse reels with zero audio gaps",
  ],
  notFor: [
    "Silent image galleries that do not need audio playback",
    "Compact sidebar widgets where artwork and display track titles cannot breathe",
  ],

  goodToKnow: [
    "Uses a dual-deck equal-power crossfade engine so jumping between tracks blends smoothly with zero silence gap or blip.",
    "Audio unlocks automatically on the visitor's first pointer, wheel, or keyboard gesture per browser autoplay rules.",
    "Supports mouse wheel, pointer drag with flick inertia, click-to-jump, ArrowUp/ArrowDown, and Space to play or pause.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Instant track and cover swaps with no dial travel.",
    keyboard: "Arrows step tracks, Space plays/pauses, Tab focuses.",
    screenReader: "Semantic track dial with labeled Play, Volume, and Seek.",
  },

  howItWorks: [
    "Wheel, horizontal drag, click, and arrow keys rotate a dormant frame-rate-independent hemisphere dial that positions track titles radially along a bottom arc.",
    "Crossing a track detent triggers a bandpass-filtered Web Audio click, fades the center-top artwork cleanly over the vibrant solid color shift, and blends Deck A and Deck B along a cos/sin equal-power curve.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Drives smooth artwork and ambient light crossfades alongside per-track base tone shifts.",
  },
  files: ["index.tsx", "use-tracklist-gallery.ts", "config.ts", "audio.ts", "styles.module.css"],

  added: "2026-08-12",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-30",
      note: "Extract hook, add rAF visibilitychange, ResizeObserver, responsive container artwork/titles.",
    },
    {
      date: "2026-12-15",
      note: "Rebuilt as a bottom hemisphere vertical track dial with hover-focus preview, reactive waveform scrubber, micro-fader volume, idle sanctuary mode, velocity-aware haptic ratchet, and gapless dual-deck crossfades.",
    },
  ],

  controls: [
    {
      type: "toggle",
      key: "fullTrack",
      label: "Full Song",
      default: false,
    },
    {
      type: "slider",
      key: "previewDuration",
      label: "Preview Length",
      default: 15,
      min: 10,
      max: 25,
      step: 1,
      unit: "s",
    },
    {
      type: "slider",
      key: "crossfadeDuration",
      label: "Audio Crossfade",
      default: 2.4,
      min: 0.8,
      max: 4.0,
      step: 0.2,
      unit: "s",
    },
    {
      type: "slider",
      key: "scrubWeight",
      label: "Dial Smoothness",
      default: 0.18,
      min: 0.08,
      max: 0.4,
      step: 0.02,
      unit: "s",
    },
    {
      type: "toggle",
      key: "hapticTick",
      label: "Detent Click",
      default: true,
    },
  ],
};
