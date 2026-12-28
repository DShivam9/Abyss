import type { ComponentBundleWeight, ComponentInteraction } from "@/lib/registry/types";

const CATEGORY_LABELS: Record<string, string> = {
  "3d": "3D",
  gallery: "Gallery",
  interaction: "Interaction",
  preloaders: "Preloaders",
  scroll: "Scroll",
  text: "Text",
  transition: "Transition",
  svg: "SVG",
  shader: "Shader",
};

const INTERACTION_LABELS: Record<ComponentInteraction, string> = {
  scroll: "Scroll",
  hover: "Hover",
  drag: "Drag",
  click: "Click",
  cursor: "Cursor",
};

const SIZING_LABELS: Record<string, string> = {
  fullscreen: "Fills the whole screen",
  contained: "Fits any box you give it",
  any: "Fits any box you give it",
  global: "Sits on top of the whole page",
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatCategoryLabel(category?: string): string {
  if (!category) return "Component";
  return CATEGORY_LABELS[category] ?? category.charAt(0).toUpperCase() + category.slice(1);
}

export function formatInteractionLabel(interaction: ComponentInteraction): string {
  return INTERACTION_LABELS[interaction] ?? interaction;
}

export function formatSizingLabel(sizing?: string): string {
  if (!sizing) return SIZING_LABELS.contained;
  return SIZING_LABELS[sizing] ?? sizing;
}

export function formatHumanDate(iso?: string): string {
  if (!iso) return "";
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso;
  const [, year, monthStr, dayStr] = match;
  const monthIndex = Number(monthStr) - 1;
  const day = Number(dayStr);
  if (monthIndex < 0 || monthIndex > 11 || Number.isNaN(day)) return iso;
  return `${day} ${MONTH_NAMES[monthIndex]} ${year}`;
}

export function isRecentlyAdded(iso?: string): boolean {
  if (!iso) return false;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return false;
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  return Date.now() - parsed <= thirtyDaysMs && Date.now() >= parsed;
}

export function formatWeightSummary(bundleWeight?: ComponentBundleWeight): {
  level: string;
  detail: string;
} {
  if (!bundleWeight) {
    return { level: "Light", detail: "" };
  }
  const level = bundleWeight.label.charAt(0).toUpperCase() + bundleWeight.label.slice(1);
  const peerSuffix =
    bundleWeight.heavyPeers.length > 0 ? `, plus ${bundleWeight.heavyPeers.join(", ")}` : "";
  return {
    level,
    detail: `adds about ${bundleWeight.componentGzipKb} KB${peerSuffix}`,
  };
}

export interface TechIconAsset {
  darkSrc: string;
  lightSrc?: string;
}

const TECH_ICON_MAP: Record<string, TechIconAsset> = {
  three: { darkSrc: "/icons/tech/threejs.svg", lightSrc: "/icons/tech/threejs-black.svg" },
  "@react-three/fiber": {
    darkSrc: "/icons/tech/threejs.svg",
    lightSrc: "/icons/tech/threejs-black.svg",
  },
  "@react-three/drei": {
    darkSrc: "/icons/tech/threejs.svg",
    lightSrc: "/icons/tech/threejs-black.svg",
  },
  gsap: { darkSrc: "/icons/tech/gsap.svg" },
  "framer-motion": { darkSrc: "/icons/tech/framer-motion.svg" },
  motion: { darkSrc: "/icons/tech/framer-motion.svg" },
  lenis: { darkSrc: "/icons/tech/lenis.svg" },
  animejs: { darkSrc: "/icons/tech/animedotjs.svg", lightSrc: "/icons/tech/animedotjs-black.svg" },
  react: { darkSrc: "/icons/tech/react.svg" },
};

export function getTechIcon(pkgName: string): TechIconAsset | null {
  return TECH_ICON_MAP[pkgName.toLowerCase()] ?? null;
}

const TECH_URL_MAP: Record<string, string> = {
  three: "https://threejs.org",
  "@react-three/fiber": "https://r3f.docs.pmnd.rs",
  "@react-three/drei": "https://drei.docs.pmnd.rs",
  gsap: "https://gsap.com",
  "framer-motion": "https://motion.dev",
  motion: "https://motion.dev",
  lenis: "https://lenis.darkroom.engineering",
  animejs: "https://animejs.com",
  "lucide-react": "https://lucide.dev",
  react: "https://react.dev",
};

export function getTechUrl(pkgName: string): string {
  return (
    TECH_URL_MAP[pkgName.toLowerCase()] ??
    `https://www.npmjs.com/package/${encodeURIComponent(pkgName)}`
  );
}

export function downloadMarkdownFile(slug: string, markdown: string): void {
  if (!markdown || typeof document === "undefined") return;
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slug}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
