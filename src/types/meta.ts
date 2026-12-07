export interface ControlConfig {
  type: "slider" | "toggle" | "select" | "color";
  key: string;
  label: string;
  default: number | boolean | string;
  description?: string;
  desc?: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { label: string; value: string }[];
  dependsOn?: { key: string; value: string | number | boolean | (string | number | boolean)[] };
}

export interface ComponentDetail {
  id: string;
  name?: string;
  label: string;
  subtitle?: string;
  filename: string;
  posterSrc?: string;
  videoSrc?: string;
  desc: string;
  slug: string;
  category: string;
  subtype: string;
  tags?: string[];
  previewType?: "shader" | "scroll" | "gallery" | "transition" | "text" | "svg";
  controls?: ControlConfig[];
  overview?: string;
  useCases?: string[];
  techStack?: string[];
  files?: string[];
  peerDependencies?: Record<string, string>;
  sizing?: string;
  engineeringNotes?: string[];
  codeUsage?: string;
  bgColor?: string;
  isNew?: boolean;
  type?: string;
  added?: string;
  updates?: { date: string; note: string }[];
}
