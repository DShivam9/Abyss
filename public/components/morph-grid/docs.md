<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->

# Morph Grid

> Scale-Morphing Editorial Grid & Center-Gather Cluster · Category: Gallery · Interaction: Hover, Click · Added Sep 24, 2026 · Updated Dec 18, 2026

An editorial photo grid that morphs fluidly across five magnification stops (50% to 150%) with split-axis curved GPU arcs, volume-preserving optical stretch, selectable transition filters (Pixel Bloom, Anamorphic), aperture-trim hover, and a click-to-gather sculptural focus cluster.

## At a Glance

| Property          | Value                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Category          | Gallery                                                                                                                                         |
| Interaction Type  | Hover, Click                                                                                                                                    |
| Layout Size       | Fits inside its container                                                                                                                       |
| Touch Support     | Tap any percentage stop (50% to 150%) to morph editorial layouts; tap any photo to center it while surrounding plates gather tightly around it. |
| Reduced Motion    | Switches editorial layouts and center-gather focus immediately without arc flight, stretch, or optical blur.                                    |
| Page Weight       | Medium (14.7 KB gzip)                                                                                                                           |
| External Packages | `gsap` (^3.12.5)                                                                                                                                |

## Install

```bash
npx shadcn@latest add https://abssy.vercel.app/r/morph-grid.json
```

| Package | Version   | Why it is needed                                                                                                                |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `gsap`  | `^3.12.5` | Powers split-axis CustomEase FLIP arcs, volume-preserving optical stretch, inner counter-drift, and center-gather choreography. |

## Quick Usage

```tsx
import { MorphGrid } from "@/components/morph-grid";

export default function Example() {
  return (
    <section style={{ minHeight: "480px", width: "100%" }}>
      <MorphGrid />
    </section>
  );
}
```

## When to Use

**Good for:**

- Editorial photo archives shifting between dense contact sheets, connected galleries, and bold diptych spreads
- Studio portfolios with tactile focus clustering without darkened modal overlays
- Visual lookbooks where smooth layout morphing and photography own the entire stage

**Not ideal for:**

- Card layouts requiring long captions, pricing, or inline forms
- Tiny sidebar widgets without horizontal breathing room

## Settings (Props)

| Setting         | Required | Default               | Options           | What it does                                                                                 |
| --------------- | -------- | --------------------- | ----------------- | -------------------------------------------------------------------------------------------- |
| `items`         | No       | `DEFAULT_MORPH_ITEMS` | `MorphGridItem[]` | Collection of editorial plates rendered in the morphing grid. Defaults to 22 curated images. |
| `defaultScale`  | No       | `"50"`                | `MorphGridScale`  | Starting magnification stop.                                                                 |
| `defaultFilter` | No       | `"pixel-bloom"`       | `MorphGridFilter` | Starting optical transition filter applied during scale and gather morphs.                   |
| `showControls`  | No       | `true`                | `boolean`         | Show the bottom-right monochrome segmented scale and filter rail.                            |
| `className`     | No       | `""`                  | `string`          | Extra CSS class applied to the outer container.                                              |
| `style`         | No       | —                     | `CSSProperties`   | Inline styles applied to the outer container.                                                |

## Good to Know

- Pass your own items array, pick defaultFilter ("pixel-bloom" | "anamorphic" | "none"), or hide the bottom-right rail with showControls={false}.
- Internal scrollbar-free container keeps stage width completely stable across all five percentage stops.
- Theme the stage via --stage-bg, --stage-rail, --stage-thumb, --stage-fg, --stage-muted, and --stage-hairline CSS variables.

## Speed & Accessibility

| Check            | Details                                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Page weight      | Medium (14.7 KB gzip)                                                                                                         |
| Off-screen pause | Yes, pauses automatically when scrolled away                                                                                  |
| Phone load       | Light                                                                                                                         |
| Reduced motion   | Switches editorial layouts and center-gather focus immediately without arc flight, stretch, or optical blur.                  |
| Keyboard         | Tab across percentage stops, filter tray, and photo plates; press Enter or Space to gather, Escape to close tray or disperse. |
| Screen reader    | Controls and plates expose aria-pressed states and all photographs preserve descriptive alt attributes.                       |

## How It Works

- Each percentage stop composes a distinct editorial layout: centered contact-strip rows at 50%, 12-col gallery with focal spans at 75%, 6-col magazine wall at 100%, 4-col folio at 125%, and 2-col diptych spreads at 150%.
- Clicking any photo glides it to viewport center while all other plates pack tightly shoulder-to-shoulder around its perimeter via equal-visual-area golden-angle spiral packing; clicking any surrounding plate live-swaps the center hero.
- Scale switches run viewport-culled split-axis curved FLIP arcs with distance-coupled arrival timing, volume-preserving optical stretch, inner-photo follow-through lag, and pure GPU bell-curve transition filters (Pixel Bloom halation, Anamorphic cine pull).

## Changelog

- **Dec 18, 2026:** Reworked Optic Grid into Morph Grid with centered 50% contact-strip default, single-seed shutter emergence, distance-coupled split-axis FLIP arcs, pure GPU bell-curve transition filters, aperture-trim hover, and scale-unified center-gather cluster.
- **Nov 29, 2026:** Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.
- **Nov 27, 2026:** Made standalone by removing shared engine imports.
