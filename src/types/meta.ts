export type ComponentInteraction = "scroll" | "hover" | "drag" | "click" | "cursor";

export type ComponentSizing = "fullscreen" | "contained" | "global";

export type PhoneLoadLevel = "light" | "medium" | "heavy";

export interface ComponentPerformance {
  pausesOffscreen: boolean;
  phoneLoad: PhoneLoadLevel;
}

export interface ComponentAccessibility {
  reducedMotion: string;
  keyboard: string;
  screenReader: string;
}

export interface ComponentUpdate {
  date: string;
  note: string;
  breaking?: boolean;
}

export interface ComponentCredit {
  name: string;
  url?: string;
  note?: string;
}

export interface ExtractedPropDoc {
  key: string;
  required: boolean;
  typeLabel: string;
  optionsLabel?: string;
  defaultValue?: string;
  description: string;
  isContent?: boolean;
}

export interface ComponentBundleWeight {
  componentGzipKb: number;
  label: PhoneLoadLevel;
  heavyPeers: string[];
}

export interface ControlConfig {
  type: "slider" | "toggle" | "select" | "color";
  key: string;
  label: string;
  default: number | boolean | string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { label: string; value: string }[];
  dependsOn?: { key: string; value: string | number | boolean | (string | number | boolean)[] };
}

/**
 * Authored per-component metadata schema (`src/components/<slug>/meta.ts`).
 * Single source of truth for plain-English editorial & operational facts.
 */
export interface ComponentMeta {
  id: string;
  slug: string;
  name: string;
  label: string;
  subtitle: string;
  category: string;
  interactions: ComponentInteraction[];
  type: "section" | "element" | "overlay" | "cursor" | "loader" | "background";
  added: string;

  intro: string;
  goodFor: string[];
  notFor?: string[];

  peerDependencies?: Record<string, string>;
  dependencyNotes?: Record<string, string>;

  sizing: ComponentSizing;
  touch: string;
  performance: ComponentPerformance;
  accessibility: ComponentAccessibility;

  goodToKnow: string[];
  howItWorks?: string[];

  files: string[];
  tags: string[];
  controls?: ControlConfig[];
  updates?: ComponentUpdate[];
  credit?: ComponentCredit;

  filename?: string;
  posterSrc?: string;
  videoSrc?: string;
  previewType?: "shader" | "scroll" | "gallery" | "transition" | "text" | "svg";
  bgColor?: string;
  isNew?: boolean;
}

/**
 * Runtime registry entry (`src/lib/registry/generated-meta.ts`).
 * Merges authored `meta.ts` with AST-extracted props and measured bundle weight.
 */
export interface ComponentDetail {
  id: string;
  slug: string;
  name?: string;
  label: string;
  subtitle?: string;
  category: string;
  interactions?: ComponentInteraction[];
  type?: string;
  added?: string;

  intro?: string;
  goodFor?: string[];
  notFor?: string[];

  peerDependencies?: Record<string, string>;
  dependencyNotes?: Record<string, string>;

  sizing?: ComponentSizing | string;
  touch?: string;
  performance?: ComponentPerformance;
  accessibility?: ComponentAccessibility;

  goodToKnow?: string[];
  howItWorks?: string[];

  files?: string[];
  tags?: string[];
  controls?: ControlConfig[];
  updates?: ComponentUpdate[];
  credit?: ComponentCredit;

  props?: ExtractedPropDoc[];
  bundleWeight?: ComponentBundleWeight;

  filename: string;
  posterSrc?: string;
  videoSrc?: string;
  previewType?: "shader" | "scroll" | "gallery" | "transition" | "text" | "svg";
  bgColor?: string;
  isNew?: boolean;
}
