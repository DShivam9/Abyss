import type { CSSProperties } from "react";

export interface CascadeGalleryProps {
  /** Image URLs displayed on the 3D rack cards.
   * @content
   */
  images?: string[];
  /** Idle forward cruising speed along the diagonal rack.
   * @default 0.016
   */
  ambientDriftSpeed?: number;
  /** Multiplier for mouse wheel scrolling speed.
   * @default 0.0065
   */
  scrollSensitivity?: number;
  /** Spacing between neighboring cards along the rack.
   * @default 0.22
   */
  stepDist?: number;
  /** How far a card lifts upward when hovered.
   * @default 1.75
   */
  hoverLiftMultiplier?: number;
  /** How strongly cards tilt forward during fast scrolling.
   * @default 1.0
   */
  dominoLean?: number;
  /** Maximum device pixel ratio for the WebGL canvas, capped at 2.
   * @default 2
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export interface PhotoCaption {
  left: string;
  right: string;
}

export const DEFAULT_IMAGES = Array.from(
  { length: 24 },
  (_, index) => `/components/cascade-gallery/photo-${String(index + 1).padStart(2, "0")}.webp`,
);

export const PHOTO_CAPTIONS: PhotoCaption[] = [
  { left: "In the silent strike,", right: "the spirit stays unyielding." },
  { left: "Every choice in motion,", right: "shapes what cannot fade." },
  { left: "At the edge of velocity,", right: "the world turns to stillness." },
  { left: "Alone beneath the cosmos,", right: "witnessing architecture of time." },
  { left: "Cold stone and silent peaks,", right: "standing against the wind." },
  { left: "When conviction is tested,", right: "only the resolve endures." },
  { left: "Beneath smoke and fire,", right: "victory needs no defense." },
  { left: "In the arena of giants,", right: "fear gives way to defiance." },
  { left: "The only rival that matters,", right: "is the shadow within." },
  { left: "Behind the dark visor,", right: "the mind locks into clarity." },
  { left: "Quiet watchful eyes,", right: "seeing what shadows conceal." },
  { left: "A spark of light mischief,", right: "in a serious world." },
  { left: "Unbroken in spirit,", right: "running wild across crimson." },
  { left: "A fleeting apparition,", right: "dissolving into memory." },
  { left: "A sea of faces,", right: "each carrying a universe." },
  { left: "Sacred geometry,", right: "poised in timeless grace." },
  { left: "Under the midnight moon,", right: "embracing the dusk." },
  { left: "Defined by shadows,", right: "revealed at the edge of light." },
  { left: "Energy into momentum,", right: "transcending human limits." },
  { left: "Sculpted in ambition,", right: "cast against the darkness." },
  { left: "A flash of burning fury,", right: "roaring into legend." },
  { left: "A battle of wills,", right: "suspended in the dust." },
  { left: "A clean solitary line,", right: "across the silent slope." },
  { left: "Wings against the canopy,", right: "rising in unison." },
];

export const CASCADE_CONSTANTS = {
  cardWidth: 3.0,
  cardHeight: 1.6875,
  dirX: 1.62,
  dirY: 0.9,
  dirZ: -0.05,
  totalCards: 120,
};

// Camera, hero inspection, and rack compression constants
export const CAMERA_Z = 42;
export const HERO_EXPAND_SCALE = 1.85;
export const HERO_LIFT_HEIGHT = 2.2;
export const HERO_TARGET_Z = 16;
export const HOVER_DRIFT_MULTIPLIER = 0.15;
export const COMPRESSED_GAP_BASE = 3.8;
