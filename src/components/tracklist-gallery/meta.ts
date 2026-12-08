import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "73",
  slug: "tracklist-gallery",
  name: "TracklistGallery",
  label: "Tracklist Gallery",
  subtitle: "Scrollable audio index with artwork crossfades",
  intro:
    "An interactive tracklist that pairs vertical scrolling and track clicks with smooth album cover crossfades, live audio playback, subtle click ticks, and per-track background color shifts.",

  category: "gallery",
  interactions: ["scroll", "click"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to scrub through tracks and tap any row to highlight its cover.",
  tags: ["Gallery", "Audio", "Tracklist", "Scroll", "GSAP"],
  previewType: "gallery",
  bgColor: "#1e3810",
  filename: "components/tracklist-gallery/hero.webp",

  goodFor: [
    "Record label and artist discography pages with audio previews",
    "Podcast or soundtrack showcases pairing artwork with chapter scrubbing",
    "Sound design portfolios letting visitors scroll through audio reels",
  ],
  notFor: [
    "Silent image galleries that do not need an audio player",
    "Tiny embeds where side-by-side artwork and large track titles cannot breathe",
  ],

  goodToKnow: [
    "Audio playback starts after the visitor's first click, tap, or keypress per browser autoplay rules.",
    "Clicking any track jumps straight to it, and clicking the progress bar seeks within the current song.",
    "Give the wrapper an explicit height such as h-screen so internal scroll scrubbing works cleanly.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Reduces scroll inertia and shortens artwork transition timing.",
    keyboard: "Standard page scrolling with Tab-focusable track rows.",
    screenReader: "Track titles, artists, and durations stay in readable DOM rows.",
  },

  howItWorks: [
    "Wheel and touch events accumulate a virtual scroll position that eases smoothly toward the active track index.",
    "Crossing a track boundary triggers a short synthesized Web Audio tick, crossfades the album artwork with GSAP, shifts the background color to match the track palette, and cues the matching audio file.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Handles artwork crossfades, track title transitions, and background color shifts.",
  },
  files: ["index.tsx", "use-tracklist-gallery.ts", "config.ts", "audio.ts", "styles.module.css"],

  added: "2026-08-12",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-30",
      note: "Extract hook, add rAF visibilitychange, ResizeObserver, responsive container artwork/titles.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "scrubSmoothness",
      label: "Scrub Weight",
      default: 0.8,
      min: 0.1,
      max: 2.0,
      step: 0.1,
      unit: "s",
    },
    {
      type: "slider",
      key: "titleSize",
      label: "Title Size",
      default: 72,
      min: 36,
      max: 120,
      step: 2,
      unit: "px",
    },
    {
      type: "slider",
      key: "artworkCrossfade",
      label: "Artwork Crossfade",
      default: 0.5,
      min: 0.1,
      max: 1.5,
      step: 0.1,
      unit: "s",
    },
    {
      type: "slider",
      key: "itemScrollDistance",
      label: "Track Height",
      default: 400,
      min: 200,
      max: 800,
      step: 50,
      unit: "px",
    },
  ],
};
