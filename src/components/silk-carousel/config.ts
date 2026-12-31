import type React from "react";

export type SilkSpreadMotif =
  | "iris"
  | "quatrefoil"
  | "pinwheel"
  | "petal5"
  | "pupil"
  | "oval"
  | "starburst"
  | "ribbon"
  | "dome";

export interface SilkSpread {
  id: string;
  title: string;
  caption: string;
  /** Optional extended editorial study paragraph shown in the scrollable folio */
  study?: string;
  /** Optional secondary exhibition notes shown deeper in the scrollable folio */
  notes?: string[];
  /** Dominant hex colors sampled directly from the artwork */
  palette?: string[];
  /** Atmospheric multi-stop background gradient derived from the artwork's color transitions */
  gradient?: [string, string, string];
  /** Unique outer die-cut card silhouette index (0..11) */
  cardCut?: number;
  /** Geometric motif metadata */
  motif?: SilkSpreadMotif;
  src: string;
  alt: string;
  /** Target display aspect ratio (width / height) of the hung cloth sheet */
  aspectRatio: number;
}

export interface SilkCarouselProps {
  /** Scroll responsiveness and glide speed.
   * @default 1.0
   */
  scrollSpeed?: number;
  /** Strength of cloth billowing and hover ripples across images.
   * @default 1.0
   */
  clothWave?: number;
  /** Live wave strength on the Silk and Carousel banner tags.
   * @default 1.0
   */
  bannerWind?: number;
  /** Spacing in pixels between images along the diagonal rail.
   * @default 20
   */
  imageGap?: number;
  /** Ordered images and detail cards displayed along the diagonal cloth marquee.
   * @content
   */
  spreads?: SilkSpread[];
  /** Maximum device pixel ratio for the WebGL canvas, capped at 2.
   * @default 1.75
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: React.CSSProperties;
}

// Curated default feel knobs — tuned by eye, do not normalize
export const DEFAULT_SCROLL_SPEED = 1.0;
export const DEFAULT_CLOTH_WAVE = 1.0;
export const DEFAULT_BANNER_WIND = 1.0;
export const DEFAULT_IMAGE_GAP = 20;
export const DEFAULT_CLOTH_SOFTNESS = 0.65;
export const DEFAULT_WEAVE_SHEEN = 0.4;

// Diagonal 3D Cloth Marquee spatial architecture — tuned by eye, do not normalize
export const MARQUEE_CAMERA_FOV_DEG = 36.87;
export const MARQUEE_CAMERA_Z = 1350;

export const MARQUEE_YAW_RAD = -0.5;
export const MARQUEE_ROLL_RAD = -0.56;
export const MARQUEE_TURN_RAD = -1.15;
export const MARQUEE_CARD_FACING_YAW_RAD = -(MARQUEE_TURN_RAD - MARQUEE_YAW_RAD);

export const MARQUEE_PLATE_HEIGHT = 480;
export const MARQUEE_PLATE_GAP = 20;

export const MARQUEE_BG_RGB: [number, number, number] = [0.918, 0.898, 0.863];

// High-FPS 21x28 XPBD cloth physics (crisp localized silk ripples + soft-saturating return + flat-plane brush)
export const CLOTH_COLS = 21;
export const CLOTH_ROWS = 28;
export const CLOTH_SUBSTEPS = 4;
export const CLOTH_PIN_RADIUS_CELLS = 1.4;
export const CLOTH_SHEAR_COMPLIANCE = 0.0000005;
export const CLOTH_BEND_COMPLIANCE = 0.000022;
export const CLOTH_MAX_PIN_VELOCITY = 2400;
export const CLOTH_MAX_PIN_ACCEL = 18000;
export const CLOTH_NORMAL_DRAG = 9.5;
export const CLOTH_NORMAL_DRAG_MAX = 4600;
export const CLOTH_STARCH_STIFFNESS = 42.0;
export const CLOTH_STARCH_SATURATION_PX = 110;
export const CLOTH_STARCH_BEYOND_RATIO = 0.22;
export const CLOTH_RELATIVE_HOLD_DAMPING = 7.6;
export const CLOTH_WORLD_DAMPING = 0.85;
export const CLOTH_UNFOLD_STRENGTH = 2.6;
export const CLOTH_HOVER_RADIUS_RATIO = 0.22;
export const CLOTH_HOVER_COUPLING = 28.0;
export const CLOTH_HOVER_PRESS_RATIO = 0.88;
export const CLOTH_HOVER_MAX_SPEED = 1350;
export const CLOTH_SLEEP_SPEED_EPSILON = 0.45;
export const CLOTH_SLEEP_OFFSET_EPSILON = 0.28;

// Smooth inertial scroll & drag constants (weighted Lenis-grade silk glide, never 1:1)
export const WHEEL_TO_SPREAD_RATIO = 0.004;
export const DRAG_TO_SPREAD_RATIO = 0.003;
export const SCROLL_GLIDE_TAU_SECONDS = 0.31;
export const DRAG_FOLLOW_TAU_SECONDS = 0.1;
export const DRAG_INERTIA_GAIN = 0.96;
export const DRAG_INERTIA_FRICTION = 3.0;
export const SCROLL_SETTLE_EPSILON = 0.00025;
export const FOCUS_HERO_ENTER_SECONDS = 1.04;
export const FOCUS_HERO_EXIT_SECONDS = 0.76;
export const FOCUS_FOLIO_ENTER_SECONDS = 1.08;
export const FOCUS_FOLIO_EXIT_SECONDS = 0.48;
export const FOCUS_FOLIO_STAGGER_T = 0.56;
export const FOCUS_DOCK_Z = 410;
export const CLICK_MAX_DRAG_PX = 8;

export const MAX_DPR = 1.5;
export const RESIZE_COMMIT_DELAY_MS = 120;

const MEDIA_BASE_PATH = "/components/silk-carousel";

export const DEFAULT_SPREADS: SilkSpread[] = [
  {
    id: "spread-01",
    title: "Vertigo",
    caption: "Black and warm ivory ribbons pulling inward toward a tight central point.",
    study:
      "Two opposing pinches bend the spiral before it drops into the middle. With no color to separate depth, contrast alone creates the pull of a deep funnel.",
    notes: [
      "The outer ivory bands start wide near the corners and compress rapidly across ten tight turns at the center. A light paper grain softens the black edges so the surface stays calm under bright light.",
      "Follow any single white stripe from the top edge and it narrows smoothly until it disappears into the dark core.",
    ],
    palette: ["#070707", "#EBE5DC", "#5A5854", "#B9B4AC"],
    gradient: ["#080808", "#181715", "#26231F"],
    cardCut: 0,
    motif: "iris",
    src: `${MEDIA_BASE_PATH}/image-01.webp`,
    alt: "Black and warm ivory op-art spiral vortex",
    aspectRatio: 0.75,
  },
  {
    id: "spread-02",
    title: "Clover",
    caption: "Four-lobed chartreuse and lilac rings closing into a sharp star center.",
    study:
      "Concentric waves pinch inward along four axes, turning round bands into petals of electric yellow-green, pale cream, and soft violet framed by thick black.",
    notes: [
      "Soft grainy shading sits along the inner rim of each petal, making the lighter colors glow against the dark channels between them.",
      "Near the middle, the loose outer curves tighten into a crisp four-pointed star that holds the whole frame steady.",
    ],
    palette: ["#0A0A0A", "#D9F508", "#9B6AE5", "#FAE7D4"],
    gradient: ["#1B2608", "#0D0E0D", "#2E1A4D"],
    cardCut: 1,
    motif: "quatrefoil",
    src: `${MEDIA_BASE_PATH}/image-02.webp`,
    alt: "Chartreuse, lilac, cream, and black star-lobed vortex",
    aspectRatio: 0.75,
  },
  {
    id: "spread-03",
    title: "Pinwheel",
    caption: "Spectrum bands twisting around a central pinwheel over jet black.",
    study:
      "Soft gradients of aqua, mint, warm yellow, and lavender run inside thick black spiral arms. Each ribbon shifts smoothly from cool blue to pale gold across its width.",
    notes: [
      "The color progression mimics light refracting across oil or glass, yet the fine printed grain keeps the neon tones grounded and warm.",
      "Wide black spaces between the arms prevent the bright hues from clashing as they accelerate toward the center.",
    ],
    palette: ["#0C0B0C", "#86A8F7", "#96ECB7", "#D6EB56"],
    gradient: ["#0B1020", "#102E2C", "#241D44"],
    cardCut: 2,
    motif: "pinwheel",
    src: `${MEDIA_BASE_PATH}/image-03.webp`,
    alt: "Iridescent rainbow pinwheel spiral on black",
    aspectRatio: 0.75,
  },
  {
    id: "spread-04",
    title: "Petal",
    caption: "Nested five-petal pastel rings stepping inward toward a dark center.",
    study:
      "Wavy rings of magenta, soft blue, and lavender repeat inward in tighter intervals. Each ring rotates slightly off-axis from the one outside it.",
    notes: [
      "Dark indigo gaps act like rests between beats, letting the bright pastel gradients breathe without blurring together.",
      "At the deepest point, the five-lobed curves pack into a dense geometric cluster that anchors the eye.",
    ],
    palette: ["#0A0915", "#C875F8", "#FB97B8", "#6897F9"],
    gradient: ["#0E0A26", "#3E164E", "#162654"],
    cardCut: 3,
    motif: "petal5",
    src: `${MEDIA_BASE_PATH}/image-04.webp`,
    alt: "Concentric pastel wavy rings receding into a center vortex",
    aspectRatio: 0.75,
  },
  {
    id: "spread-05",
    title: "Cobalt",
    caption: "Cobalt, rose pink, and cream bands coiling into a round dark pupil.",
    study:
      "Wide curved stripes sweep diagonally across the poster before tightening into an almost circular center. Cool blue warms into blush pink and ivory along the bends.",
    notes: [
      "The black dividers start heavy along the outer corners and thin into hairline strokes near the core, driving a steady rotational pull.",
      "Warm peach highlights balance the deep cobalt shadows so the flat graphic reads like a lit curved wall.",
    ],
    palette: ["#0B0118", "#1B48F7", "#FC88D5", "#FDE7CD"],
    gradient: ["#0E0424", "#102878", "#45133B"],
    cardCut: 4,
    motif: "pupil",
    src: `${MEDIA_BASE_PATH}/image-05.webp`,
    alt: "Cobalt blue, rose pink, and cream concentric spiral",
    aspectRatio: 0.75,
  },
  {
    id: "spread-06",
    title: "Tunnel",
    caption: "Floating ovals of vermilion, magenta, and cream curving into a dark shaft.",
    study:
      "Separate elliptical shapes replace continuous lines, stepping smaller along a bent tunnel that turns sharply out of sight.",
    notes: [
      "Each oval carries a grainy fade from bright tangerine to deep rose. The pale cream tiles on the right side catch the brightest light while inner tiles darken into red.",
      "The black background flows freely between every shape, letting simple size progression carry the entire sense of depth.",
    ],
    palette: ["#030101", "#FB7702", "#FA2828", "#FBDBB9"],
    gradient: ["#1A0506", "#540F14", "#642706"],
    cardCut: 5,
    motif: "oval",
    src: `${MEDIA_BASE_PATH}/image-06.webp`,
    alt: "Curved tunnel of orange, crimson, and cream elliptical dots on black",
    aspectRatio: 0.75,
  },
  {
    id: "spread-07",
    title: "Sunburst",
    caption: "Scalloped starburst waves in burnt orange, dusty violet, and parchment.",
    study:
      "Twelve-pointed rings expand outward from a tiny central star, blending warm citrus orange into muted purple across every wave.",
    notes: [
      "Coarse risograph grain sits inside the orange and violet fills, giving the sharp geometry a printed poster feel.",
      "Thick black valleys carve deep separation between each ring so the radial rhythm stays clear from center to edge.",
    ],
    palette: ["#030202", "#FB6703", "#7738C5", "#F5DBC3"],
    gradient: ["#1C0B05", "#341754", "#582206"],
    cardCut: 6,
    motif: "starburst",
    src: `${MEDIA_BASE_PATH}/image-07.webp`,
    alt: "Scalloped starburst vortex in orange, violet, cream, and black",
    aspectRatio: 0.75,
  },
  {
    id: "spread-08",
    title: "Swirl",
    caption: "Vermilion orange and cobalt blue ribbons meeting in a tight spiral eye.",
    study:
      "Two bold complementary hues lock together with warm cream and black. Wide arcs pinch sharply on both sides before coiling into the middle.",
    notes: [
      "Placing saturated orange right beside royal blue keeps the edges vibrating without needing gradients or blur.",
      "The narrow cream stripes break up the heavy primary tones and trace the fastest path into the center.",
    ],
    palette: ["#030203", "#F93702", "#0157F5", "#F8DAB8"],
    gradient: ["#081E5A", "#0D0B12", "#591405"],
    cardCut: 7,
    motif: "ribbon",
    src: `${MEDIA_BASE_PATH}/image-08.webp`,
    alt: "Vermilion orange, cobalt blue, cream, and black spiral vortex",
    aspectRatio: 0.75,
  },
  {
    id: "spread-09",
    title: "Domes",
    caption: "Warped cobalt and chartreuse checkerboards bulging into convex domes.",
    study:
      "A regular square lattice swells outward into rounded spheres. Larger tiles sit at each crest while compressed tiles tuck into the valleys.",
    notes: [
      "Bright orange seams run along the pinched borders where neighboring domes meet, sharpening the shift from convex swell to flat grid.",
      "High contrast between deep blue, acid yellow-green, and cream pushes each inflated sphere forward off the plane.",
    ],
    palette: ["#02149A", "#E1FA28", "#F84C17", "#F8EACB"],
    gradient: ["#02149A", "#0829CF", "#093F61"],
    cardCut: 8,
    motif: "dome",
    src: `${MEDIA_BASE_PATH}/image-09.webp`,
    alt: "Warped checkerboard spheres in cobalt blue, chartreuse, orange, and cream",
    aspectRatio: 0.75,
  },
  {
    id: "spread-10",
    title: "Vortex",
    caption: "Monochrome study in ivory and lampblack built from pure rotational symmetry.",
    study:
      "Stripped down to two tones, the spiral relies entirely on line weight and curvature to pull the eye inward.",
    notes: [
      "From across a room, the pinched outer bands read like two folded planes meeting at a single point.",
      "Up close, light surface grain keeps the warm off-white stripes from feeling harsh against the black.",
    ],
    palette: ["#070707", "#EBE5DC", "#5A5854", "#B9B4AC"],
    gradient: ["#080808", "#181715", "#26231F"],
    cardCut: 9,
    motif: "iris",
    src: `${MEDIA_BASE_PATH}/image-01.webp`,
    alt: "Black and warm ivory op-art spiral vortex",
    aspectRatio: 0.75,
  },
  {
    id: "spread-11",
    title: "Helios",
    caption: "Warm orange and crimson ovals receding along a curved dark corridor.",
    study:
      "Discrete oval cells shrink smoothly along an off-center curve, drawing attention down a bright tunnel of sunset tones.",
    notes: [
      "Pale cream ovals along the right rim hold the highest brightness, balancing the dense cluster of dark red cells along the inner bend.",
      "Every black gap shrinks in exact step with the colored tiles, keeping the perspective curve tight and legible.",
    ],
    palette: ["#030101", "#FB7702", "#FA2828", "#FBDBB9"],
    gradient: ["#1A0506", "#540F14", "#642706"],
    cardCut: 10,
    motif: "oval",
    src: `${MEDIA_BASE_PATH}/image-06.webp`,
    alt: "Curved tunnel of orange, crimson, and cream elliptical dots on black",
    aspectRatio: 0.75,
  },
  {
    id: "spread-12",
    title: "Convex",
    caption: "Inflated geometric lattice pairing deep cobalt with electric chartreuse.",
    study:
      "Flat checkerboard coordinates bend into rounded volume, turning a strict grid into a field of pressurized domes.",
    notes: [
      "Thin vermilion lines mark the saddle seams between four neighboring spheres and reveal the underlying grid.",
      "Alternating blue, cream, and yellow-green tiles make the inflated centers appear to hover off the surface.",
    ],
    palette: ["#02149A", "#E1FA28", "#F84C17", "#F8EACB"],
    gradient: ["#02149A", "#0829CF", "#093F61"],
    cardCut: 11,
    motif: "dome",
    src: `${MEDIA_BASE_PATH}/image-09.webp`,
    alt: "Warped checkerboard spheres in cobalt blue, chartreuse, orange, and cream",
    aspectRatio: 0.75,
  },
];
