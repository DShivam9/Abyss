/**
 * Abyss — Releases Data
 *
 * Rules for writing entries (from docs/craft/writing.md):
 * 1. Title: Max 6 words, name component or fix ("Added Gimbal Stream", "Fixed drawer scroll").
 * 2. Summary: 1 simple sentence of user-visible impact.
 * 3. Bullets: Max 4 items, <=12 words each, only user-visible changes.
 * 4. Jargon: No internal refactor details, no unneeded adjectives.
 * 5. Links: Include affectedSlugs to link to component showcases.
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
    date: "2026-12-23",
    displayDate: "Dec 23, 2026 • Branch Preview",
    tags: ["IMPROVEMENT", "MAJOR"],
    milestone: {
      version: "v1.0",
      phase: "Part III · Component Upgrades",
    },
    title: "Abyss v1.0 · Part III — Component Reworks & Polish",
    summary:
      "Ongoing v1.0 upgrade pass reworking and elevating existing components with studio-grade motion, zero-reflow performance, and refined site polish.",
    affectedSlugs: [
      "ascii-motion",
      "scroll-expand",
      "dark-mirror-aisle",
      "sphere-gallery",
      "morph-grid",
      "linen-scroll",
      "tracklist-gallery",
      "hover-shelf",
    ],
    sections: [
      {
        label: "Site & Docs",
        items: [
          "Added hover prefetching on Collection cards and Navigator drawer for faster showcase loads",
          "Smoothed page-load transitions across showcase components with zero frame jumps",
          "Moved showcase media to edge CDN delivery with faster, lighter image and video assets",
          "Renamed Parameters popover to Tuning with smooth animated reset across controls",
          "Simplified component info sheets and upgraded Good for bullets to crisp checkmarks",
          "Redesigned component Inspired from section with dotted-leader reference links",
        ],
      },
      {
        label: "ASCII Motion",
        slug: "ascii-motion",
        items: [
          "Renamed Ripple Scramble to ASCII Motion with live eye video and photo modes",
          "Added center-out almond load reveal, pixel title, and weighted depth particles",
          "Added cursor-reactive iris color and smooth fluid pointer wake across ASCII glyphs",
          "Added Source, Zoom, Cell Size, Fluid Radius, and Fluid Intensity controls",
        ],
      },
      {
        label: "Scroll Expand",
        slug: "scroll-expand",
        items: [
          "Renamed Polyptych Formation to Scroll Expand with a per-word opening reveal",
          "Added four switchable formations: Center, Pinwheel, Cascade, and Arch",
          "Added smooth damped scroll, internal photo parallax, and word-by-word closing text",
          "Added live Formation, Panel Gap, Hero Span, and Parallax Depth controls",
        ],
      },
      {
        label: "Dark Mirror Aisle",
        slug: "dark-mirror-aisle",
        items: [
          "Renamed Cinema Aisle to Dark Mirror Aisle with deeper framing, curved front walls, and mixed image + video support",
          "Upgraded the floor to living obsidian liquid with live reflections, pointer wakes, and luminous click ripples",
          "Added waterline emergence on load, click-to-center inspection rail with natural aspect ratios, and domino submergence exit",
          "Improved playback smoothness and off-screen pausing for lighter GPU usage",
        ],
      },
      {
        label: "Morph Grid",
        slug: "morph-grid",
        items: [
          "Renamed Optic Grid to Morph Grid with centered 50% default contact-strip layout and 22 exhibition plates",
          "Added single-seed shutter page-load choreography with staggered multi-velocity curved GPU emergence",
          "Rebuilt 50%–150% scale morphs with distance-coupled settle timing, optical stretch, and GPU bell-curve filters",
          "Unified click-to-gather hero and surrounding crowd proportions smoothly across all five magnification stops",
        ],
      },
      {
        label: "Linen Scroll",
        slug: "linen-scroll",
        items: [
          "Reworked Paper Curve into Linen Scroll with centered solo exhibition plates and baseline museum captions",
          "Added varied diagonal scroll glides with axis-matched cylindrical curvature, weighted exhale, and curved glide-in entry",
          "Added velvety idle waves that crossfade off on scroll and compression-buckled tabletop cloth folds under the pointer",
          "Replaced media with upscaled WebP stills and sharpened muted MP4 clips rendered on a single-pass WebGL stage",
        ],
      },
      {
        label: "Tracklist Gallery",
        slug: "tracklist-gallery",
        items: [
          "Rebuilt layout into a center-top artwork stage above a bottom hemisphere vertical track dial",
          "Added dual-deck cosine crossfades, 15s peak-hook previews with Full Song toggle, and reactive 36-bar waveform scrubber",
          "Added 8-bar micro-fader volume control, velocity-aware mechanical scroll haptic ratchet, and smooth hover-focus stage dim",
          "Added zero-blip ceremonial load choreography and 15-second idle sanctuary mode until pointer or wheel wake",
        ],
      },
      {
        label: "Hover Shelf",
        slug: "hover-shelf",
        items: [
          "Reworked Accordion Wall into Hover Shelf with 4-corner concave portrait cutouts and GPU translate3d glides",
          "Added critically-damped spring hover sweeps, spring-synced title waves, and subtle ambient image parallax",
          "Added 3-beat easeInOutQuart page-load choreography and live Plate Width, Corner Scoop, and Parallax controls",
        ],
      },
      {
        label: "Sphere Gallery",
        slug: "sphere-gallery",
        items: [
          "Renamed 3D Shatter Sphere to Sphere Gallery with 72 connected obsidian cards and 19 native-aspect WebP photos",
          "Added 5-second spin-down plunge with shell-locked optics and blend-mode display title revealed inside the dome",
          "Added Orbital Spiral Fresnel rim bleed with inward iris-crawl eclipse, straight-forward 3D unbend select, and velvety reverse close",
          "Added calm full-gallery darkroom slide stepping, hairline arrows, 4 damped live controls, and zero-stutter GPU/raycast fast paths",
        ],
      },
    ],
    items: [
      "Site & Docs: Added hover chunk prefetching, zero-jump page-load entrance timing across 6 components, edge CDN media delivery, and silkier milestone changelog cards",
      "Scroll Expand: Reworked Polyptych Formation with four switchable formations, smooth damped scroll, internal photo parallax, and per-word reveals",
      "Morph Grid: Reworked Optic Grid into a centered 50% contact-strip gallery with single-seed shutter emergence, distance-coupled FLIP morphs, GPU bell-curve filters, and scale-unified click-to-gather focus",
      "Linen Scroll: Reworked Paper Curve into an exhibition linen scroll feed with diagonal cylindrical curvature, curved glide-in entry, velvety idle waves, and tabletop cloth folds",
      "Tracklist Gallery: Rebuilt into a bottom hemisphere vertical track dial with gapless dual-deck crossfades, reactive waveform scrubber, micro-fader volume, haptic ratchet, ceremonial load, and idle sanctuary mode",
      "Hover Shelf: Reworked Accordion Wall with concave 4-corner portraits, critically-damped spring glides, 3-beat load, and live controls",
      "Sphere Gallery: Rebuilt into a 72-plate obsidian dome with 5s spin-down plunge, Orbital Spiral Fresnel optics, inward iris-crawl 3D unbend select, calm full-gallery stepping, and 4 live controls",
    ],
  },
  {
    id: "commit-48",
    date: "2026-12-09",
    displayDate: "Dec 9, 2026 • Branch Preview",
    tags: ["IMPROVEMENT", "MAJOR"],
    milestone: {
      version: "v1.0",
      phase: "Part II · Home Page Next",
    },
    title: "Abyss v1.0 · Part II — Docs, AI & Controls",
    summary:
      "Completed the docs pipeline, interactive AI agent showcase, milled hardware parameter controls, animated icon suite, and 60fps performance overhaul. Home page redesign is the final remaining piece for v1.0.",
    items: [
      "Rebuilt live parameters popover with milled hardware faders, spring physics, and rolling numbers",
      "Redesigned top-right showcase dock with animated icons and ticket-stamp active state",
      "Added one-click .zip source bundle download and drag-to-dismiss code plate notch",
      "Rebuilt component info sheet with quick-start guide, prop reference, and .md export",
      "Unified all 22 component docs, READMEs, and /llms.txt from a single source",
      "Added interactive AI agent showcase on /docs with direct Claude and ChatGPT launch",
      "Added full prefers-reduced-motion support across split stage, faders, icons, and AI buddy",
      "Optimized live parameter faders to pure GPU transforms with rAF-batched WebGL updates",
      "Optimized /docs AI buddy to 60fps with CSS-var eyes, memoization, and lazy loading",
      "Added zero-dependency client-side .zip bundler for instant source downloads",
      "Fixed AI buddy idle-lock sticking when cursor rested over tool buttons",
      "Fixed metadata validation and enforced zero-drift docs checks across all 22 components",
    ],
  },
  {
    id: "commit-47",
    date: "2026-12-08",
    displayDate: "Dec 8, 2026 • Branch Preview",
    tags: ["IMPROVEMENT", "MAJOR"],
    milestone: {
      version: "v1.0",
      phase: "Part I · Studio & Collection",
    },
    title: "Abyss v1.0 · Part I — Collection & Showcase Studio",
    summary:
      "Rebuilt the collection page, 50/50 split-stage showcase, sliding code plate, mechanical left navigator, and site-wide chrome across light and dark themes.",
    items: [
      "Redesigned Collection page with floating bottom filter dock and ambient fluid shader",
      "Rebuilt component showcase with velvety 50/50 split stage and sliding code plate",
      "Rebuilt left navigator drawer with mechanical louver ticks and edge-to-edge scroll",
      "Added full light and dark theme parity across showcase, drawers, and code plate",
      "Refined navbar command dock, cookie modal, legal sidebar, and releases popover styling",
      "Replaced heavy hover previews with GPU louver waves and lightweight cursor video previews",
      "Fixed 3D and scroll component resizing during split-stage transitions across showcase",
      "Fixed collection interaction filtering to read directly from component metadata",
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
      "Simplified every component into a cleaner 3–5 file structure",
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
      "gravity-cursor",
      "mosaic-loader",
      "linen-scroll",
      "parallax-bleed",
      "counter-reel",
      "ripple-scramble",
      "theme-toggle-redesign",
      "tracklist-gallery",
    ],
    items: [
      "Animations sleep off-screen to save battery and GPU power",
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
    title: "Polished Paper Curve Component",
    summary:
      "Refined scroll fluidity, added smooth entry and exit fades, and balanced depth motion across media.",
    affectedSlugs: ["linen-scroll"],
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
    title: "New in the collection: Paper Curve",
    summary:
      "Added Paper Curve, a vertical media runway that curves and unbends like paper off a press as you scroll.",
    affectedSlugs: ["linen-scroll"],
    items: [
      "Interactive 3D paper scroll runway for mixed-media collections",
      "Velocity-responsive curvature that flexes dynamically with scroll speed",
      "Support for mixed aspect ratios across images and looping video clips",
      "Live interactive controls for curve depth, flex, and edge flare",
    ],
  },
  {
    id: "commit-38",
    date: "2026-09-28",
    displayDate: "Sep 28, 2026 • 18:30 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Component Polish & Motion Stability II",
    summary:
      "Finalized kinetic feedback, physical shutter dynamics, and calibrated interaction precision across library components.",
    affectedSlugs: [
      "gravity-cursor",
      "ripple-scramble",
      "counter-reel",
      "parallax-bleed",
      "mosaic-loader",
      "hover-shelf",
      "cursor-fall",
    ],
    items: [
      "Natural cursor tracking with rhythmic shutter waterfall cascade on Gravity Cursor",
      "Calibrated typographic grid density and slider bounds on Ripple Scramble",
      "Refined 3D column runway inertia and concave geometry on Parallax Column",
      "Enhanced full-bleed progressive blur overlays and monolith accordion interactions",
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
      "hover-media-stream",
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
    title: "New in the collection: Optic Grid",
    summary: "Added Optic Grid, an image grid with smooth layout switching and zoom controls.",
    affectedSlugs: ["optic-grid"],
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
      "Synchronized interactive source maps, refined Cascade Gallery controls, and expanded component documentation.",
    affectedSlugs: [
      "cascade-gallery",
      "tracklist-gallery",
      "dark-mirror-aisle",
      "mosaic-loader",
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
      "Introduced dynamic GPU tier detection, refresh-rate normalization, and automatic canvas fidelity scaling across all showcases.",
    affectedSlugs: ["gimbal-stream", "cyclorama-matrix", "dark-mirror-aisle", "dual-wave"],
    items: [
      "Dynamic GPU hardware profiling with automatic DPR and fidelity scaling",
      "Continuous frame rate monitoring with seamless tier recovery and downgrade",
      "Delta-time normalization ensuring identical animation speeds across high-refresh displays",
      "Native reduced-motion support across all interactive components and canvas engines",
    ],
  },
  {
    id: "commit-33",
    date: "2026-09-20",
    displayDate: "Sep 20, 2026 • 00:35 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    commitHash: "7ae71ae",
    title: "Refined Quick Search & Edge Delivery",
    summary:
      "Refined universal command palette glass aesthetics, synchronized navigation kinetics, and boosted static edge delivery across showcases.",
    items: [
      "Tuned Command Palette search capsule with crystal glass clarity and calibrated geometry",
      "Integrated continuous celestial kinetic rotation within quick navigation modal",
      "Pre-rendered showcase architecture for instant zero-latency page transitions",
      "Hardened platform delivery pipelines, telemetry configurations, and security headers",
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
    tags: ["IMPROVEMENT", "MAJOR", "REMOVAL"],
    title: "Polished Dual Wave & Asset Cleanup",
    summary:
      "Synchronized Dual Wave reel physics, updated gallery assets, and purged obsolete legacy components.",
    affectedSlugs: ["dual-wave", "sphere-gallery"],
    items: [
      "Synchronized Dual Wave column alignment for simultaneous center-focus illumination",
      "Added smooth shutter entrance transition and animated center card reveals",
      "Migrated Dual Wave and 3D Shatter Sphere assets to local WebP format",
      "Purged deprecated experimental components and legacy asset directories",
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
    title: "New in the collection: Cinema Aisle",
    summary:
      "Introduced Cinema Aisle, an infinite 3D video corridor with real-time floor reflections and interactive controls.",
    affectedSlugs: ["dark-mirror-aisle"],
    items: [
      "Added 3D video corridor with curved gallery walls and continuous scrolling",
      "Real-time video floor reflections across an obsidian glass runway",
      "Ambient auto-drift tracking flight with responsive drag and wheel controls",
      "Interactive parameters for wall flare, velocity, reflection sheen, and width",
    ],
  },
  {
    id: "commit-28",
    date: "2026-09-01",
    displayDate: "Sep 01, 2026 • 23:10 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Mosaic Loader",
    summary:
      "Introduced the Mosaic Loader preloader component, refined curtain parallax transitions, and improved asset delivery pipelines.",
    affectedSlugs: ["mosaic-loader"],
    items: [
      "Added Mosaic Loader with 18-card quantum cycling and inline image previews",
      "Refined upward curtain parallax roll-up and unclipped continuous counter",
      "Introduced skeleton loaders across showcase views for zero layout shift",
      "Optimized WebP image delivery and eager asset prefetching pipelines",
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
      "Updated project README with complete architecture overview and installation guides",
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
    id: "commit-25",
    date: "2026-08-27",
    displayDate: "Aug 27, 2026 • 22:30 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Major Frontend Architecture & Collection Overhaul",
    summary:
      "Comprehensive site-wide polish across typography, search performance, showcase drawers, and added 3D collection finale.",
    items: [
      "Streamlined global typography with consolidated font loading for faster page rendering",
      "Added 3D celestial star finale with unrolling kinetic typography to the Collection page",
      "Faster Command Palette (Cmd+K) search with tiered relevance matching and clean empty states",
      "Enhanced showcase control drawers with smooth physics dragging and unified matte aesthetic",
      "Dynamic bottom control bar that smoothly docks above the reveal footer",
    ],
  },
  {
    id: "commit-24",
    date: "2026-08-26",
    displayDate: "Aug 26, 2026 • 20:45 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Theme Toggle Redesign",
    summary:
      "Introduced an architectural redesign for light and dark mode toggles with physical 3D dial and lamp cord variants.",
    affectedSlugs: ["theme-toggle-redesign"],
    items: [
      "Tactile 3D Push Dial with mechanical plunge and circular expanding wave transition",
      "Interactive Lamp Pull Cord with realistic beaded chain physics and acoustic snaps",
      "Selectable variants in the parameters drawer for instant customization",
      "Added dedicated Recreation chapter on the Collection page",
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
    id: "commit-22",
    date: "2026-08-24",
    displayDate: "Aug 24, 2026 • 21:15 IST",
    tags: ["IMPROVEMENT", "MAJOR", "REMOVAL"],
    title: "Reworked Pillar Gallery",
    summary: "Replaced old accordion wall with a new vertical pillar gallery and fullscreen view.",
    affectedSlugs: ["hover-shelf"],
    items: [
      "Replaced old accordion wall with Pillar Gallery and 8 curated artworks",
      "Click any pillar to expand into a full-height gallery view",
      "Ambient background lighting that smoothly blends behind active pillars",
      "Removed obsolete components and old prototype galleries",
    ],
  },
  {
    id: "commit-21",
    date: "2026-08-22",
    displayDate: "Aug 22, 2026 • 22:30 IST",
    tags: ["IMPROVEMENT", "MAJOR"],
    title: "Docs, Changelog & Collection Overhaul",
    summary:
      "Comprehensive redesign across Docs, Changelog, and Collection with new navigation systems, smooth animations, and 3D finales.",
    items: [
      "Redesigned Docs portal with package manager installation guides and tech stack overview",
      "Sticky reveal curtain footer on solid ice-blue background with rotating 3D star centerpiece",
      "Redesigned Changelog with multi-tag badges (Major, Addition, Fix, Removal) and active filters",
      "Changelog search bar with real-time gliding caret cursor and instant query matching",
      "Wide horizon laser finale section with unrolling typography and dynamic 3D piece",
      "Floating scroll-to-top button with smooth dual-arrow roll animation",
      "New Collection catalog with curated vibe chapters, grid/masonry toggle, and alphabetical sorting",
      "Floating bottom control pill on Collection page for instant layout and search adjustments",
      "Universal Command Palette (Cmd+K) wired across all website pages with instant component jumping",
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
    tags: ["COMPONENT", "MAJOR", "ADDITION", "REMOVAL"],
    title: "New in the collection: Hover Media Stream",
    summary:
      "New full-width video and image stream with horizon reveal lines and ambient backdrops.",
    affectedSlugs: ["hover-media-stream"],
    items: [
      "Full-width media lines that expand on hover with ambient video backdrops",
      "Removed obsolete Cursor Trail, Cursor Wake, and Orbit Ring components",
      "Controls drawer sliders no longer interfere with 3D canvas backgrounds",
      "Dynamic tab titles when switching browser tabs",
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
      "gravity-cursor",
      "ripple-scramble",
      "counter-reel",
    ],
    items: [
      "Tactile ratchet audio feedback on track scrolling",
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
    title: "New in the collection: 3D Shatter Sphere",
    summary: "Interactive hero section with 3D rolling typography and shatter globe.",
    affectedSlugs: ["sphere-gallery"],
    items: [
      "Interactive 3D globe that shatters into floating tiles on click",
      "Rolling 3D headline typography with smooth mouse tilt",
      "Action button with hover arrow reveal",
      "Optimized WebGL loop for steady 60fps rendering",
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
    affectedSlugs: ["cursor-fall"],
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
      "Reliable asset and image loading on production CDN",
    ],
  },
  {
    id: "commit-0e",
    date: "2026-08-10",
    displayDate: "Aug 10, 2026 • 21:24 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: 3D Reel Text",
    summary: "Kinetic 3D typography roll with 12 directional cascade variants and dividers.",
    items: [
      "3D text roll interaction with dynamic depth shading",
      "12 cascade directions including wave, center-out, and random",
      "Scroll-triggered horizontal divider lines with wipe animations",
      "Rolling variant counter indicator",
    ],
  },
  {
    id: "commit-0d",
    date: "2026-08-09",
    displayDate: "Aug 09, 2026 • 21:55 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Cursor Fall & Snake Trail",
    summary: "Atmospheric 3D floating cards and continuous cursor-following image snake.",
    affectedSlugs: ["cursor-fall", "image-snake-trail"],
    items: [
      "Cursor Fall: 3D cards tumbling in zero gravity",
      "Image Snake Trail: smooth cursor tracking with recoil wrap",
      "Depth desaturation as cards move deeper into the void",
      "Custom tuning controls in showcase inspector",
    ],
  },
  {
    id: "commit-0c",
    date: "2026-08-08",
    displayDate: "Aug 08, 2026 • 21:05 IST",
    tags: ["FIX"],
    title: "Fixed Scroll Lock & Arc Drift",
    summary: "Fixed drawer scroll locking and improved Arc Drift Gallery momentum.",
    items: [
      "Prevented background page scrolling when opening drawers",
      "Smoother curved thumbnail drift on scroll wheel navigation",
    ],
  },
  {
    id: "commit-0a",
    date: "2026-08-08",
    displayDate: "Aug 08, 2026 • 16:38 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Arc Drift Gallery",
    summary: "Curved thumbnail gallery with center-axis background image crossfades.",
    items: [
      "Curved thumbnail drift aligned along an elliptical arc",
      "Background image crossfade when cards pass the center axis",
      "Interactive controls panel for curvature and drift speed",
    ],
  },
  {
    id: "commit-0b",
    date: "2026-08-08",
    displayDate: "Aug 08, 2026 • 16:38 IST",
    tags: ["IMPROVEMENT"],
    title: "Improved Gravity Cursor Physics",
    summary: "Smoother element spawning and reduced GPU shadow overhead.",
    affectedSlugs: ["gravity-cursor"],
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
    id: "commit-4",
    date: "2026-07-29",
    displayDate: "Jul 29, 2026 • 20:25 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Cuboid & Monolith 3D",
    summary: "New 3D Cuboid and Monolith geometry variations for 3D Shatter.",
    affectedSlugs: ["sphere-gallery"],
    items: [
      "Interactive 3D Cuboid and Monolith shape variations",
      "Updated HUD overlay styling and responsive scaling",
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
    id: "commit-8",
    date: "2026-07-16",
    displayDate: "Jul 16, 2026 • 18:15 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Clip Morph",
    summary: "Clip-path morphing animations with smooth inertia scrolling.",
    items: [
      "Interactive clip-path morphing transitions",
      "Smooth inertia scrolling on showcase pages",
    ],
  },
  {
    id: "commit-9",
    date: "2026-07-14",
    displayDate: "Jul 14, 2026 • 16:40 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Parallax Column",
    summary: "Multi-column parallax scrolling with custom controls and backlight glow.",
    affectedSlugs: ["counter-reel"],
    items: [
      "Parallax Column component with customizable scroll speeds",
      "Backlight flare and infinite scroll on Venetian Blinds",
    ],
  },
  {
    id: "commit-10",
    date: "2026-07-13",
    displayDate: "Jul 13, 2026 • 14:20 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Orbit Ring Gallery",
    summary: "Circular orbiting card carousel with responsive tilt.",
    items: [
      "Orbit Ring Gallery component with 3D card rotation",
      "Interactive orbit controls and perspective adjustments",
    ],
  },
  {
    id: "commit-11",
    date: "2026-07-07",
    displayDate: "Jul 07, 2026 • 19:10 IST",
    tags: ["COMPONENT", "MAJOR", "ADDITION"],
    title: "New in the collection: Deepwood Glimmer",
    summary: "Interactive stage lighting effect with ambient shimmer.",
    items: [
      "Deepwood Glimmer ambient lighting component",
      "Enter Stage navigation button on homepage",
    ],
  },
];
