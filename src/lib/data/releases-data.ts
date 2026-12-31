/**
 * Abyss — Releases Data
 *
 * Rules for writing entries (from docs/craft/writing.md):
 * 1. Title: Max 6 words, name component or fix ("Added Gimbal Stream", "Fixed drawer scroll").
 * 2. Summary: 1 simple sentence of user-visible impact.
 * 3. Bullets: Max 4 items, <=12 words each, only user-visible changes.
 * 4. Jargon: No internal refactor details, no unneeded adjectives.
 * 5. Links: Include affectedSlugs to link to component showcases.
 * 6. Rounded Milestone Card (`milestone: { version, phase }` + `sections`):
 *    Reserve ONLY for major revamps or large-scale versioned passes (e.g. v1.0 Parts I-III,
 *    v2.0 overhauls, multi-component rewrites). Regular single-component drops, small tweaks,
 *    and bug fixes MUST omit `milestone` so they render as standard timeline rows.
 */

export type ReleaseTag =
  "COMPONENT" | "IMPROVEMENT" | "FIX" | "MAJOR" | "ADDITION" | "REMOVAL" | "MINOR";

export interface ReleaseMilestone {
  version: string;
  phase: string;
}

export interface ReleaseSection {
  label: string;
  slug?: string;
  items: string[];
}

export interface ReleaseEntry {
  id: string;
  date: string;
  displayDate: string;
  tag?: ReleaseTag;
  tags?: ReleaseTag[];
  /**
   * Renders this entry inside the rounded milestone card + version pill (`is-milestone`).
   * Use ONLY for major revamps or large-scale versioned releases; omit for normal drops/fixes.
   */
  milestone?: ReleaseMilestone;
  title: string;
  summary: string;
  commitHash?: string;
  items: string[];
  sections?: ReleaseSection[];
  affectedSlugs?: string[];
  videoSrc?: string;
  breaking?: boolean;
  migrationNote?: string;
}

export const RELEASES_DATA: ReleaseEntry[] = [
  {
    id: "commit-49",
    date: "2026-12-30",
    displayDate: "Dec 30, 2026",
    tags: ["IMPROVEMENT", "MAJOR"],
    milestone: {
      version: "v1.0",
      phase: "Part III",
    },
    title: "Component Reworks & Polish",
    summary:
      "Reworked twelve components from the ground up, added the Preloaders category, and cleaned up the showcase and docs.",
    affectedSlugs: [
      "deck-cursor",
      "void-cursor",
      "horizon-loader",
      "ascii-motion",
      "scroll-expand",
      "dark-mirror-aisle",
      "sphere-gallery",
      "morph-grid",
      "silk-carousel",
      "tracklist-gallery",
      "hover-shelf",
      "reel-carousel",
    ],
    sections: [
      {
        label: "Site & Docs",
        items: [
          "Added the Preloaders category and simplified component info sheets",
          "Redesigned the Releases page with a full-width header, unified filter rail, and live video previews on component drops",
          "Added newest and oldest sorting, expand or collapse all controls, and full section search on Releases",
          "Lighter, faster-loading images and videos across the library",
          "Updated the Tuning panel with smooth animated reset",
          "Smoothed hover pill transitions and page-load animations site-wide",
        ],
      },
      {
        label: "Deck Cursor",
        slug: "deck-cursor",
        items: [
          "Rebuilt as Deck Cursor with hand-dealt prints that telescope forward into a squared deck",
          "Added spring reception pulses and smooth glide-into-cursor absorb exit",
          "Added White and Dark background toggle with difference-blended NewBlack title",
          "Zero external dependencies with Background, Spacing, Image Size, and Recall Speed controls",
        ],
      },
      {
        label: "Void Cursor",
        slug: "void-cursor",
        items: [
          "Rebuilt as Void Cursor with a locked straight-on camera and upright native-aspect prints",
          "Added gap-free cursor path interpolation and a continuous tail-first void plunge",
          "Added centered NewBlack title with difference blend mode and masked word reveal",
          "Simplified controls to Background, Spacing, Image Size, and Fall Speed",
        ],
      },
      {
        label: "Reel Carousel",
        slug: "reel-carousel",
        items: [
          "Rebuilt as Reel Carousel with a curved horizontal video strip and gentle auto-drift",
          "Added four selectable edge filters in Tuning: Defocus, Prism, Frost, and Grain",
          "Added bottom-up entrance wave, split curved heading, and filter-matched Play and Close cursor pill",
          "Added click-to-center screening view with live progress scrubber and smooth neighbor parting",
        ],
      },
      {
        label: "Horizon Loader",
        slug: "horizon-loader",
        items: [
          "Rebuilt as Horizon Loader with a travelling counter and leading progress line",
          "Added word-by-word intro copy with automatic pause on hidden tabs",
          "Added three hero reveals: Arc, Split, and Strips with individual photography",
          "Added an inline bottom dock and Duration, Roll Speed, and Reveal Speed controls",
        ],
      },
      {
        label: "ASCII Motion",
        slug: "ascii-motion",
        items: [
          "Added live eye video and photo modes with smooth switching",
          "Added center-out opening reveal, pixel title, and layered depth particles",
          "Added cursor-reactive iris color and fluid pointer wake across ASCII characters",
          "Added Source, Zoom, Cell Size, Fluid Radius, and Fluid Intensity controls",
        ],
      },
      {
        label: "Scroll Expand",
        slug: "scroll-expand",
        items: [
          "Added a word-by-word opening reveal and full-bleed scroll expansion",
          "Added four switchable layouts: Center, Pinwheel, Cascade, and Arch",
          "Added weighted scroll feel, photo parallax, and word-by-word closing text",
          "Added live Formation, Panel Gap, Hero Span, and Parallax Depth controls",
        ],
      },
      {
        label: "Dark Mirror Aisle",
        slug: "dark-mirror-aisle",
        items: [
          "Added deeper framing, curved front walls, and mixed photo and video support",
          "Added live liquid floor reflections, pointer wakes, and glowing click ripples",
          "Added rising waterline entrance, click-to-center rail view, and smooth submerge exit",
          "Paused playback off-screen to keep frame rates steady",
        ],
      },
      {
        label: "Morph Grid",
        slug: "morph-grid",
        items: [
          "Added a centered 50% default contact-strip view with 22 exhibition plates",
          "Added shutter opening reveal with staggered card entrance",
          "Rebuilt 50% to 150% scale transitions with smoother timing and subtle optical stretch",
          "Balanced click-to-focus sizing across all five zoom stops",
        ],
      },
      {
        label: "Silk Carousel",
        slug: "silk-carousel",
        items: [
          "Rebuilt and renamed as Silk Carousel on a diagonal 3D cloth marquee",
          "Added a stepped 4-beat page load with smooth weighted scroll inertia",
          "Added waving Silk and Carousel atelier tags with punched eyelets",
          "Added click-to-inspect view with color-matched scrollable artwork folios",
        ],
      },
      {
        label: "Tracklist Gallery",
        slug: "tracklist-gallery",
        items: [
          "Rebuilt layout with a top artwork stage above a curved bottom track dial",
          "Added smooth audio crossfades, 15s hook previews with Full Song toggle, and a waveform scrubber",
          "Added compact volume control, subtle scroll click feedback, and focus dimming on hover",
          "Added an idle view that settles after 15 seconds until you move or scroll",
        ],
      },
      {
        label: "Hover Shelf",
        slug: "hover-shelf",
        items: [
          "Rebuilt with curved 4-corner portrait cutouts and smooth hover glides",
          "Added spring-driven hover sweeps, lifted titles, and subtle image parallax",
          "Added stepped page-load entrance and live Plate Width, Corner Scoop, and Parallax controls",
        ],
      },
      {
        label: "Sphere Gallery",
        slug: "sphere-gallery",
        items: [
          "Rebuilt as a 72-plate dark dome with native-aspect photos",
          "Added a 5-second spin-down entrance that reveals the title inside the dome",
          "Added smooth edge glow, click-to-focus zoom, and gentle close animation",
          "Added keyboard arrow stepping and 4 live tuning controls",
        ],
      },
    ],
    items: [
      "Reworked eight components from the ground up with cleaner motion and controls",
      "Lighter, faster-loading images and videos across the library",
      "Simplified component info sheets, tuning reset, and release cards",
    ],
  },
  {
    id: "commit-48",
    date: "2026-12-09",
    displayDate: "Dec 9, 2026 • Branch Preview",
    tags: ["IMPROVEMENT", "MAJOR"],
    milestone: {
      version: "v1.0",
      phase: "Part II",
    },
    title: "Docs, AI & Controls",
    summary:
      "Added the new docs pages, direct AI agent launchers, live tuning controls, and one-click code downloads.",
    items: [
      "Rebuilt the live tuning panel with smoother sliders and value readouts",
      "Redesigned the top-right showcase toolbar with animated icons",
      "Added one-click ZIP downloads and drag-to-close on the code panel",
      "Rebuilt the component info sheet with quick-start guides, prop tables, and Markdown export",
      "Added direct Claude and ChatGPT launch buttons on the Docs page",
      "Added reduced-motion support across the showcase, sliders, and icons",
      "Fixed the Docs character getting stuck when hovering over tool buttons",
    ],
  },
  {
    id: "commit-47",
    date: "2026-12-08",
    displayDate: "Dec 8, 2026 • Branch Preview",
    tags: ["IMPROVEMENT", "MAJOR"],
    milestone: {
      version: "v1.0",
      phase: "Part I",
    },
    title: "Collection & Showcase Studio",
    summary:
      "Rebuilt the collection page, split-screen component showcase, sliding code view, and left navigator across light and dark modes.",
    items: [
      "Redesigned the Collection page with a floating bottom filter bar and ambient background",
      "Rebuilt the component showcase with a 50/50 split view and sliding code panel",
      "Rebuilt the left component navigator drawer with smooth scrolling",
      "Matched light and dark themes across the showcase, drawers, and code panel",
      "Updated the top navigation bar, command search, cookie settings, and legal pages",
      "Switched list hover previews to lighter video cards",
      "Fixed 3D and scroll components resizing smoothly when opening the split view",
      "Fixed interaction filters on the Collection page",
    ],
  },
  {
    id: "commit-46",
    date: "2026-12-07",
    displayDate: "Dec 7, 2026 • 00:08 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "CLI Install, AI Copy & Nav Polish",
    summary:
      "Added one-command CLI installs, AI agent copy prompts, streamlined component files, and refined navigation drawer motion.",
    items: [
      "Added one-line shadcn CLI install commands across all 22 components",
      "Added Copy for AI Agent prompt with live prop settings",
      "Simplified every component into a cleaner 3 to 5 file structure",
      "Refined navigation drawer with sequential tab tuck and synced backdrop",
    ],
  },
  {
    id: "commit-45",
    date: "2026-12-03",
    displayDate: "Dec 3, 2026 • 01:30 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Redesigned Docs, Releases, and Navigation",
    summary:
      "Launched the new documentation portal and redesigned the navigation bar, footer, and releases changelog.",
    items: [
      "Added a centered documentation portal with smooth section transitions",
      "Redesigned the top navigation bar, command palette, and footer",
      "Rebuilt the releases page with live search, filters, and timeline navigation",
      "Smoothed component entrance timings and button hover interactions",
    ],
  },
  {
    id: "commit-44",
    date: "2026-12-01",
    displayDate: "Dec 1, 2026 • 12:40 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Logo Folio",
    summary:
      "Added Logo Folio, an interactive fan of seven marks you can drag, toss with spring momentum, and inspect in 3D.",
    affectedSlugs: ["logo-folio"],
    videoSrc: "/components/logo-folio/preview.mp4",
    items: [
      "Curved seven-mark fan with spring drag and toss momentum",
      "Focused 3D inspection view with matte shaded cards",
      "Subtle audio cues on selection, stepping, and close",
      "Full keyboard navigation and reduced-motion support",
    ],
  },
  {
    id: "commit-43",
    date: "2026-10-09",
    displayDate: "Oct 9, 2026 • 21:15 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Gooey Loop",
    summary:
      "Added Gooey Loop, a horizontal card carousel where photos peek through letter cutouts that liquefy on hover.",
    affectedSlugs: ["gooey-loop"],
    items: [
      "Continuous card loop with smooth wheel and drag interaction",
      "Typographic cutouts revealing underlying imagery across each card",
      "Interactive hover effect that liquefies cutout edges on cursor movement",
      "Adjustable scroll speed and card parallax drift settings",
    ],
  },
  {
    id: "commit-42",
    date: "2026-10-09",
    displayDate: "Oct 9, 2026 • 20:30 IST",
    tags: ["IMPROVEMENT", "MINOR"],
    title: "Refined Navigation and Page Layouts",
    summary:
      "Streamlined the main landing page, updated top navigation, and removed edge blur across all pages.",
    items: [
      "Removed top blur vignette for crisper contrast across every page",
      "Main landing page now features a centered title and search dock",
      "Redesigned 404 page with clean layout and fast navigation links",
      "Updated interactive button accents to match signature frost blue",
    ],
  },
  {
    id: "commit-41",
    date: "2026-10-05",
    displayDate: "Oct 5, 2026 • 21:15 IST",
    tags: ["IMPROVEMENT", "FIX", "MINOR"],
    title: "Off-Screen Animation Sleep",
    summary:
      "Components now pause animations when scrolled out of view and release graphics memory cleanly during page transitions.",
    affectedSlugs: [
      "sphere-gallery",
      "cascade-gallery",
      "dark-mirror-aisle",
      "cyclorama-matrix",
      "dual-wave",
      "erosion-map",
      "gimbal-stream",
      "deck-cursor",
      "horizon-loader",
      "silk-carousel",
      "parallax-bleed",
      "counter-reel",
      "ascii-motion",
      "theme-toggle-redesign",
      "tracklist-gallery",
    ],
    items: [
      "Animations sleep off-screen to save battery and power",
      "Motion resumes smoothly with no jumps when scrolling back",
      "Clean graphics memory release prevents crashes during page navigation",
      "Consistent motion timing across high-refresh displays",
    ],
  },
  {
    id: "commit-40",
    date: "2026-10-01",
    displayDate: "Oct 1, 2026 • 15:30 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Polished Linen Scroll Component",
    summary:
      "Refined scroll fluidity, added smooth entry and exit fades, and balanced depth motion across media.",
    affectedSlugs: ["silk-carousel"],
    items: [
      "Smooth fade transitions as media enters and exits the viewport",
      "Balanced multi-layer depth glide between adjacent photos and videos",
      "Simplified interactive controls with intuitive, everyday naming",
      "Adaptive animation fluidity across all monitor refresh rates",
    ],
  },
  {
    id: "commit-39",
    date: "2026-09-30",
    displayDate: "Sep 30, 2026 • 20:30 IST",
    tags: ["COMPONENT", "ADDITION"],
    title: "New in the collection: Linen Scroll",
    summary:
      "Added Linen Scroll, a vertical media runway that curves and unbends softly as you scroll.",
    affectedSlugs: ["silk-carousel"],
    items: [
      "Interactive curved scroll runway for mixed-media collections",
      "Velocity-responsive curvature that flexes dynamically with scroll speed",
      "Support for mixed aspect ratios across images and looping video clips",
      "Live interactive controls for curve depth, flex, and parallax",
    ],
  },
  {
    id: "commit-38",
    date: "2026-09-28",
    displayDate: "Sep 28, 2026 • 18:30 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Component Polish & Motion Stability II",
    summary:
      "Finalized motion feedback, shutter dynamics, and interaction precision across library components.",
    affectedSlugs: [
      "deck-cursor",
      "ascii-motion",
      "counter-reel",
      "parallax-bleed",
      "horizon-loader",
      "hover-shelf",
      "void-cursor",
    ],
    items: [
      "Natural cursor tracking with rhythmic shutter cascade on Gravity Cursor",
      "Calibrated character grid density and slider bounds on ASCII Motion",
      "Refined 3D column inertia and concave geometry on Counter Reel",
      "Enhanced full-bleed progressive blur overlays and Hover Shelf interactions",
    ],
  },
  {
    id: "commit-37",
    date: "2026-09-26",
    displayDate: "Sep 26, 2026 • 21:30 IST",
    tags: ["IMPROVEMENT", "FIX", "MAJOR"],
    title: "Component Polish & Motion Stability",
    summary:
      "Refined motion smoothness, physics feedback, and visual presentation across library components.",
    affectedSlugs: [
      "tracklist-gallery",
      "theme-toggle-redesign",
      "reel-carousel",
      "cyclorama-matrix",
      "erosion-map",
      "dual-wave",
    ],
    items: [
      "Added smooth exponential glide animations when changing active audio tracks",
      "Refined lamp cord physics simulation and responsive card framing",
      "Corrected font weight loading and typography rendering across displays",
      "Improved animation loop stability and interaction responsiveness",
    ],
  },
  {
    id: "commit-36",
    date: "2026-09-24",
    displayDate: "Sep 24, 2026 • 20:30 IST",
    tags: ["COMPONENT", "ADDITION"],
    title: "New in the collection: Morph Grid",
    summary: "Added Morph Grid, an image grid with smooth layout switching and zoom controls.",
    affectedSlugs: ["morph-grid"],
    items: [
      "Switch between five distinct grid arrangements smoothly",
      "Adjust grid density with interactive zoom controls",
      "Choose from built-in visual image filters",
      "Interactive showcase preview and documentation",
    ],
  },
  {
    id: "commit-35",
    date: "2026-09-20",
    displayDate: "Sep 20, 2026 • 20:25 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    commitHash: "17ff1e3",
    title: "Showcase Documentation & Component Polish",
    summary:
      "Updated interactive code previews, refined Cascade Gallery controls, and expanded component documentation.",
    affectedSlugs: [
      "cascade-gallery",
      "tracklist-gallery",
      "dark-mirror-aisle",
      "horizon-loader",
      "theme-toggle-redesign",
    ],
    items: [
      "Synchronized interactive source code explorer across all library component showcases",
      "Polished Cascade Gallery clock typography with discrete number updates and custom layout",
      "Standardized component controls, engineering guides, and documentation across the library",
      "Added tech stack badge indicators and audio engine support",
    ],
  },
  {
    id: "commit-34",
    date: "2026-09-20",
    displayDate: "Sep 20, 2026 • 01:25 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    commitHash: "7f54ad6",
    title: "Adaptive Performance & Hardware Scaling",
    summary:
      "Added automatic quality scaling and display refresh-rate matching across all showcases.",
    affectedSlugs: ["gimbal-stream", "cyclorama-matrix", "dark-mirror-aisle", "dual-wave"],
    items: [
      "Automatic visual quality scaling based on device capability",
      "Continuous frame rate monitoring with smooth quality recovery",
      "Delta-time normalization ensuring identical animation speeds across high-refresh displays",
      "Native reduced-motion support across all interactive components and canvas engines",
    ],
  },
  {
    id: "commit-32",
    date: "2026-09-18",
    displayDate: "Sep 18, 2026 • 19:30 IST",
    tags: ["IMPROVEMENT"],
    commitHash: "221e1af",
    title: "Added Cookie Consent & Preferences",
    summary:
      "Introduced a site-wide cookie consent card with local storage preference management and footer settings trigger.",
    items: [
      "Added obsidian glass cookie consent card with smooth spring physics",
      "Granular preference controls for necessary storage, speed insights, and analytics",
      "Site-wide footer trigger allowing visitors to re-open and update cookie preferences anytime",
      "Linked privacy policy and terms documentation directly within notice copy",
    ],
  },
  {
    id: "commit-31",
    date: "2026-09-18",
    displayDate: "Sep 18, 2026 • 18:05 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Polished Dual Wave & Media Assets",
    summary: "Synchronized Dual Wave reel motion and upgraded gallery imagery across components.",
    affectedSlugs: ["dual-wave", "sphere-gallery"],
    items: [
      "Synchronized Dual Wave column alignment for simultaneous center-focus illumination",
      "Added smooth shutter entrance transition and animated center card reveals",
      "Upgraded Dual Wave and Sphere Gallery imagery to crisp WebP format",
    ],
  },
  {
    id: "commit-30",
    date: "2026-09-16",
    displayDate: "Sep 16, 2026 • 00:40 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Cyclorama Matrix",
    summary:
      "Introduced Cyclorama Matrix, a curved 3D gallery matrix with liquid momentum drag and perimeter depth blur.",
    affectedSlugs: ["cyclorama-matrix"],
    items: [
      "Added curved 3D gallery matrix with continuous canvas navigation",
      "Liquid momentum drag physics with fluid spring zoom on hold",
      "Perimeter depth blur with optical rack-focus edge fading",
      "Interactive parameter controls for curvature and friction",
    ],
  },
  {
    id: "commit-29",
    date: "2026-09-03",
    displayDate: "Sep 03, 2026 • 18:15 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Dark Mirror Aisle",
    summary:
      "Introduced Dark Mirror Aisle, an infinite 3D video corridor with real-time floor reflections and interactive controls.",
    affectedSlugs: ["dark-mirror-aisle"],
    items: [
      "Added 3D video corridor with curved gallery walls and continuous scrolling",
      "Real-time video floor reflections across a dark reflective runway",
      "Ambient auto-drift flight with responsive drag and wheel controls",
      "Interactive controls for wall flare, speed, reflection sheen, and width",
    ],
  },
  {
    id: "commit-28",
    date: "2026-09-01",
    displayDate: "Sep 01, 2026 • 23:10 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Mosaic Loader",
    summary:
      "Introduced the Mosaic Loader preloader component, refined curtain parallax transitions, and sped up media loading.",
    affectedSlugs: ["horizon-loader"],
    items: [
      "Added Mosaic Loader with 18-card quantum cycling and inline image previews",
      "Refined upward curtain parallax roll-up and unclipped continuous counter",
      "Introduced skeleton loaders across showcase views for zero layout shift",
      "Faster WebP image loading across galleries and previews",
    ],
  },
  {
    id: "commit-27",
    date: "2026-08-31",
    displayDate: "Aug 31, 2026 • 19:15 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Open Source Release & Documentation",
    summary:
      "Updated documentation, component guides, and added official Apache 2.0 licensing for the open-source release.",
    items: [
      "Updated project overview and installation guides",
      "Added official Apache 2.0 license for open-source distribution",
      "General performance, accessibility, and smooth navigation polish",
    ],
  },
  {
    id: "commit-26",
    date: "2026-08-28",
    displayDate: "Aug 28, 2026 • 15:35 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Website Refresh & Legal Pages",
    summary:
      "Refreshed docs and changelog layouts, and added a custom 404 page alongside dedicated legal pages.",
    items: [
      "Added a custom 404 page",
      "Redesigned docs layout for cleaner reading and navigation",
      "Streamlined changelog design with quick search and filter tags",
      "Added Terms of Service and Privacy Policy pages",
    ],
  },
  {
    id: "commit-24",
    date: "2026-08-26",
    displayDate: "Aug 26, 2026 • 20:45 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Theme Toggle Redesign",
    summary:
      "Introduced a light and dark mode toggle with interactive 3D push dial and lamp pull cord variants.",
    affectedSlugs: ["theme-toggle-redesign"],
    items: [
      "3D Push Dial with mechanical plunge and circular expanding wave transition",
      "Interactive Lamp Pull Cord with beaded chain physics and click audio",
      "Switchable variants in the live tuning panel for instant customization",
    ],
  },
  {
    id: "commit-23",
    date: "2026-08-26",
    displayDate: "Aug 26, 2026 • 14:55 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Cascade Gallery",
    summary:
      "Added Cascade Gallery, an editorial diagonal stream showcase with continuous conveyor motion and interactive photo inspection.",
    affectedSlugs: ["cascade-gallery"],
    items: [
      "Diagonal conveyor stream with continuous scrolling and momentum physics",
      "Click any photograph to expand into focused inspection with paired editorial captions",
      "Interactive cursor pill with fluid tilting and live context labels",
      "Real-time controls for card density, hover tab pull, and domino inertia lean",
    ],
  },
  {
    id: "commit-20",
    date: "2026-08-21",
    displayDate: "Aug 21, 2026 • 23:55 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Gimbal Stream",
    summary: "New 3D gallery with gyroscopic card rings and scroll-driven orbit.",
    affectedSlugs: ["gimbal-stream"],
    items: [
      "3D card ring that orbits on scroll and auto-drifts when idle",
      "Chamber backdrop with dynamic wave lighting",
      "Hover any card to inspect with cursor detail pill",
      "Controls for drift speed, orbit speed, and card curvature",
    ],
  },
  {
    id: "commit-19",
    date: "2026-08-20",
    displayDate: "Aug 20, 2026 • 20:15 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Hover Media Stream",
    summary:
      "New full-width video and image stream with horizon reveal lines and ambient backdrops.",
    affectedSlugs: ["reel-carousel"],
    items: [
      "Full-width media rows that expand on hover with ambient video backdrops",
      "Subtle audio click feedback and smooth letter-spacing motion",
      "Controls drawer sliders stay isolated from 3D canvas backgrounds",
    ],
  },
  {
    id: "commit-18",
    date: "2026-08-19",
    displayDate: "Aug 19, 2026 • 21:40 IST",
    tags: ["IMPROVEMENT", "MAJOR", "REMOVAL"],
    title: "Reworked Tracklist Gallery",
    summary: "Updated Tracklist Gallery with mechanical audio feedback and rebuilt navigation.",
    affectedSlugs: ["tracklist-gallery"],
    items: [
      "Audio playback with mechanical scroll click feedback",
      "Audio auto-fades when switching browser tabs",
      "Floating dock navigation across all showcase views",
      "Removed legacy drawer and story viewer navigation",
    ],
  },
  {
    id: "commit-17",
    date: "2026-08-18",
    displayDate: "Aug 18, 2026 • 00:48 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Showcase Refinements & Audio Feedback",
    summary: "Refined tracklist interaction, typography, and tuning controls across components.",
    affectedSlugs: [
      "tracklist-gallery",
      "dual-wave",
      "deck-cursor",
      "ascii-motion",
      "counter-reel",
    ],
    items: [
      "Mechanical click audio feedback on track scrolling",
      "Expanded album cover artwork with color-synced ambient glow",
      "New live parameter controls for Dual Wave and Gravity Cursor",
      "Smoother track title transitions on selection",
    ],
  },
  {
    id: "commit-16",
    date: "2026-08-12",
    displayDate: "Aug 12, 2026 • 13:46 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Tracklist Gallery",
    summary: "Audio-driven album showcase with kinetic cover artwork and ambient color palettes.",
    affectedSlugs: ["tracklist-gallery"],
    items: [
      "Interactive tracklist with synchronized audio previews",
      "Ambient background crossfading matching active album artwork",
      "Kinetic cover transitions when scrolling tracks",
    ],
  },
  {
    id: "commit-15",
    date: "2026-08-11",
    displayDate: "Aug 11, 2026 • 22:20 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Sphere Gallery",
    summary: "Interactive 3D spherical gallery with smooth drag rotation and focus zoom.",
    affectedSlugs: ["sphere-gallery"],
    items: [
      "Interactive 3D spherical dome with drag inertia and smooth camera tilt",
      "Click any card to focus smoothly into view",
      "Smoother rendering loop for steady 60fps playback",
    ],
  },
  {
    id: "commit-14",
    date: "2026-08-11",
    displayDate: "Aug 11, 2026 • 13:35 IST",
    tags: ["IMPROVEMENT", "MAJOR", "REMOVAL"],
    title: "Library Rebrand to Abyss",
    summary: "Rebranded the library to Abyss with curated component previews.",
    items: [
      "Rebranded component collection under the Abyss library",
      "High-resolution WebP preview cards across catalog",
      "Retired experimental prototypes for upcoming redesigns",
    ],
  },
  {
    id: "commit-13",
    date: "2026-08-11",
    displayDate: "Aug 11, 2026 • 13:30 IST",
    tags: ["FIX"],
    title: "Fixed Cursor Fall Camera Orbit",
    summary: "Expanded camera perspective and smoothed edge-tracking for Cursor Fall.",
    affectedSlugs: ["void-cursor"],
    items: [
      "Wider 3D camera field of view for spacious void effect",
      "Smoother camera tilt during fast mouse swipes",
      "Scroll wheel zoom response for continuous camera depth",
    ],
  },
  {
    id: "commit-0f",
    date: "2026-08-10",
    displayDate: "Aug 10, 2026 • 21:37 IST",
    tags: ["FIX"],
    title: "Fixed Production Scroll Alignment",
    summary:
      "Resolved full-screen container height alignment and asset loading on live deployments.",
    items: [
      "Fixed full-screen container height alignment across browsers",
      "Faster, more reliable image and video loading in production",
    ],
  },
  {
    id: "commit-0d",
    date: "2026-08-09",
    displayDate: "Aug 09, 2026 • 21:55 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Cursor Fall",
    summary: "Atmospheric 3D floating cards that tumble in depth as you move your cursor.",
    affectedSlugs: ["void-cursor"],
    items: [
      "3D cards tumbling in zero gravity with smooth pointer response",
      "Depth desaturation as cards move deeper into the background",
      "Live tuning controls in the showcase inspector",
    ],
  },
  {
    id: "commit-0b",
    date: "2026-08-08",
    displayDate: "Aug 08, 2026 • 16:38 IST",
    tags: ["IMPROVEMENT"],
    title: "Improved Gravity Cursor Physics",
    summary: "Smoother element spawning and lighter drop shadows.",
    affectedSlugs: ["deck-cursor"],
    items: [
      "Smoother hold-to-spawn interaction on high refresh rate displays",
      "Optimized physics simulation frame rates",
      "Refined card shadows for cleaner visual clarity",
    ],
  },
  {
    id: "commit-1",
    date: "2026-08-07",
    displayDate: "Aug 07, 2026 • 19:09 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Added Catalog Search",
    summary: "Search bar with text scramble effect and technical documentation suite.",
    items: [
      "Full-width catalog search bar with animated text scramble",
      "Interactive code highlight viewer for documentation",
      "Direct repository links and navigation shortcuts",
    ],
  },
  {
    id: "commit-2",
    date: "2026-08-07",
    displayDate: "Aug 07, 2026 • 14:10 IST",
    tags: ["FIX"],
    title: "Fixed Drawer Scroll Bleed",
    summary: "Isolated scrolling in side drawers to prevent background page movement.",
    items: [
      "Isolated wheel and touch scrolling inside drawer containers",
      "Prevented background page movement during drawer interactions",
    ],
  },
  {
    id: "commit-3",
    date: "2026-08-07",
    displayDate: "Aug 07, 2026 • 14:03 IST",
    tags: ["IMPROVEMENT"],
    title: "Optimized Component Load Speed",
    summary: "Faster initial load times and smoother component initialization.",
    items: [
      "Improved initial component load and render times",
      "Reduced bundle size and removed unused dependencies",
    ],
  },
  {
    id: "commit-5",
    date: "2026-07-28",
    displayDate: "Jul 28, 2026 • 21:33 IST",
    tags: ["IMPROVEMENT"],
    title: "Refined Dual Wave Presets",
    summary: "Updated parameter presets and smoothed wave motion fluidity.",
    affectedSlugs: ["dual-wave"],
    items: [
      "Added new default parameter presets for wave intensity",
      "Enhanced wave line animation fluidity",
    ],
  },
  {
    id: "commit-6",
    date: "2026-07-25",
    displayDate: "Jul 25, 2026 • 00:20 IST",
    tags: ["IMPROVEMENT"],
    title: "Polished Hover Physics",
    summary: "Smoother mouse hover response and interaction physics.",
    items: [
      "Smoothed cursor hover response across interactive cards",
      "Cleaned up animation warnings",
    ],
  },
  {
    id: "commit-7",
    date: "2026-07-23",
    displayDate: "Jul 23, 2026 • 23:30 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Text Animation Collection",
    summary: "New kinetic typography components and redesigned top navigation bar.",
    items: [
      "Text animation component category added to library",
      "Redesigned top navigation bar across showcase pages",
    ],
  },
  {
    id: "commit-9",
    date: "2026-07-14",
    displayDate: "Jul 14, 2026 • 16:40 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Counter Reel",
    summary: "Multi-column parallax scrolling reel with custom speed controls.",
    affectedSlugs: ["counter-reel"],
    items: [
      "Multi-column parallax scroll reel with adjustable scroll speeds",
      "Smooth opposing column motion and depth layering",
    ],
  },
];
