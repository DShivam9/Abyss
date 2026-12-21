import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "81",
  slug: "morph-grid",
  name: "MorphGrid",
  label: "Morph Grid",
  subtitle: "Scale-Morphing Editorial Grid & Center-Gather Cluster",
  intro:
    "An editorial photo grid that morphs fluidly across five magnification stops (50% to 150%) with split-axis curved GPU arcs, volume-preserving optical stretch, selectable transition filters (Pixel Bloom, Anamorphic), aperture-trim hover, and a click-to-gather sculptural focus cluster.",

  category: "gallery",
  interactions: ["hover", "click"],
  type: "section",
  sizing: "contained",
  touch:
    "Tap any percentage stop (50% to 150%) to morph editorial layouts; tap any photo to center it while surrounding plates gather tightly around it.",
  tags: ["GSAP", "FLIP Layout", "Editorial Grid", "Center Gather", "Optical Stretch"],
  previewType: "gallery",
  filename: "components/morph-grid/flame-crowned-noir-guardian.png",

  goodFor: [
    "Editorial photo archives shifting between dense contact sheets, connected galleries, and bold diptych spreads",
    "Studio portfolios with tactile focus clustering without darkened modal overlays",
    "Visual lookbooks where smooth layout morphing and photography own the entire stage",
  ],
  notFor: [
    "Card layouts requiring long captions, pricing, or inline forms",
    "Tiny sidebar widgets without horizontal breathing room",
  ],

  goodToKnow: [
    'Pass your own items array, pick defaultFilter ("pixel-bloom" | "anamorphic" | "none"), or hide the bottom-right rail with showControls={false}.',
    "Internal scrollbar-free container keeps stage width completely stable across all five percentage stops.",
    "Theme the stage via --stage-bg, --stage-rail, --stage-thumb, --stage-fg, --stage-muted, and --stage-hairline CSS variables.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion:
      "Switches editorial layouts and center-gather focus immediately without arc flight, stretch, or optical blur.",
    keyboard:
      "Tab across percentage stops, filter tray, and photo plates; press Enter or Space to gather, Escape to close tray or disperse.",
    screenReader:
      "Controls and plates expose aria-pressed states and all photographs preserve descriptive alt attributes.",
  },

  howItWorks: [
    "Each percentage stop composes a distinct editorial layout: centered contact-strip rows at 50%, 12-col gallery with focal spans at 75%, 6-col magazine wall at 100%, 4-col folio at 125%, and 2-col diptych spreads at 150%.",
    "Clicking any photo glides it to viewport center while all other plates pack tightly shoulder-to-shoulder around its perimeter via equal-visual-area golden-angle spiral packing; clicking any surrounding plate live-swaps the center hero.",
    "Scale switches run viewport-culled split-axis curved FLIP arcs with distance-coupled arrival timing, volume-preserving optical stretch, inner-photo follow-through lag, and pure GPU bell-curve transition filters (Pixel Bloom halation, Anamorphic cine pull).",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Powers split-axis CustomEase FLIP arcs, volume-preserving optical stretch, inner counter-drift, and center-gather choreography.",
  },
  files: ["index.tsx", "use-morph-grid.ts", "config.ts", "styles.module.css"],

  added: "2026-09-24",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.",
    },
    {
      date: "2026-12-18",
      note: "Reworked Optic Grid into Morph Grid with centered 50% contact-strip default, single-seed shutter emergence, distance-coupled split-axis FLIP arcs, pure GPU bell-curve transition filters, aperture-trim hover, and scale-unified center-gather cluster.",
    },
  ],

  controls: [],
};
