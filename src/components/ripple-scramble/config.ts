import type { CSSProperties } from "react";

export type RippleScrambleVariant = "classic" | "editorial" | "matrix" | "nebula";

export interface RippleScrambleProps {
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Maximum device pixel ratio for the 2D canvas, capped at 2.
   * @default 2
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Color theme and scramble glyph character set.
   * @default "classic"
   */
  variant?: RippleScrambleVariant;
  /** Outward expansion speed of click ripples in pixels per second.
   * @default 950
   */
  waveSpeed?: number;
  /** Milliseconds a letter stays scrambled before resolving back.
   * @default 340
   */
  scrambleDuration?: number;
  /** Font size in pixels for the canvas typography grid.
   * @default 24
   */
  fontSize?: number;
  /** Vertical line-height multiplier between rows of text.
   * @default 1.65
   */
  lineHeightScale?: number;
  /** Resting text opacity when no wave is passing through.
   * @default 0.32
   */
  staticOpacity?: number;
}

export interface WaveInstance {
  cx: number;
  cy: number;
  radius: number;
  startTime: number;
}

export interface CharNode {
  char: string;
  x: number;
  y: number;
  scrambleUntil: number;
}

export const ALPHA_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export const MATRIX_CHARS = "ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ9876543210ABCDEF@#$%&*+=-";

export const QUANTUM_CHARS = "αβγδεζηθικλμνξοπρστυφχψωhbar∫∬∭∇∂∆∏∑∞≈≠≤≥±×÷1010101";

export const EDITORIAL_CHARS = "IVXLCDMivxlcdm";

export const NEBULA_CHARS = "★☆✦✧✶✴︎✹✺▲▼◆◇●○∎◈⬡⬢1010101";

export const SINGULARITY_CHARS = "01Ø∞Ω∇∂Δ∫∬∭∇∏∑⊕⊗⊙⊛⊜✦✧✶";

export const BASE_MANIFESTO =
  "Standard typography is inert, dead ink on passive screens. Surface dynamics treats every letterform as an elastic node bound by acoustic tension. When perturbed, energy radiates in concentric waves, temporarily destabilizing order into pure mathematical chaos before settling into crystal focus. At rest, the composition exerts zero computational strain. It maintains strict architectural stillness with crisp contrast, mathematical grid alignment, and unyielding legibility. Stillness is not static, it is kinetic potential waiting for intentional tactile input. Impact creates a 360 degree radial wave front. As the perimeter expands, characters inside the active wavefront undergo instantaneous quantum state swaps into mathematical symbols while lifting vertically along an organic fluid displacement curve. Chaos is fleeting. As the energy vector passes beyond a character coordinate, an exponential damping filter forces the glyph to decode back to its original semantic state, restoring pristine reading legibility with razor sharp precision. Concentric energy dispersion operates across the full typographic field. Clicking at any coordinate initiates a localized perturbation that propagates omnidirectionally. Multiple interactions create complex interference patterns, where wave fronts overlap, amplify, and decay in real time. The surface behaves like a still liquid medium. Each letterform acts as a Discrete Fourier node, holding its original spatial coordinate while responding dynamically to external acoustic forces. As the wave dissipates into the margins, order is restored naturally without mechanical interruption. Reading becomes a physical dialogue between reader and medium. The text is not merely consumed visually, it responds physically to touch, demonstrating that digital typography can possess weight, surface tension, and liquid inertia. Every character across the entire viewport participates in this continuous acoustic lattice. Bound by proximity and fluid velocity, the entire canvas acts as a unified typographic surface waiting to be disrupted by tactile touch. Quantum state coherence governs the lattice boundary. Rather than static glyph positions, the system computes spatial momentum for every character, ensuring that perturbation waves propagate with physical authenticity. As energy spreads outward from the focal point, adjacent nodes experience secondary harmonic oscillations, creating subtle micro ripples that echo across the typographic landscape long after the primary wavefront has passed beyond the screen bounds. ";

export const CONTINUOUS_TEXT_WALL = BASE_MANIFESTO.repeat(3);

// Baked defaults for optimal wave physics and high-frame-rate rendering
export const BAKED_RING_WIDTH = 60; // px wave band width
export const BAKED_RIPPLE_POWER = 4; // px vertical displacement
export const BAKED_WAKE_RADIUS = 40; // px cursor wake interaction radius

// Pre-computed Alpha Lookup Table (0 to 100) to eliminate GC string allocations in 120FPS render loop
export const ALPHA_STR_TABLE: string[] = Array.from({ length: 101 }, (_, i) =>
  (i / 100).toFixed(2),
);
