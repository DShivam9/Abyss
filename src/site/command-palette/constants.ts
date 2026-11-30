import {
  Compass,
  Layers,
  Code2,
  GitCommitHorizontal,
  Lock,
  Scale,
  Cookie,
  LucideIcon,
} from "lucide-react";

export interface StaticPageItem {
  name: string;
  path: string;
  icon: LucideIcon;
  iconType: string;
  keywords: string[];
}

export const STATIC_PAGES: StaticPageItem[] = [
  {
    name: "Home",
    path: "/",
    icon: Compass,
    iconType: "compass",
    keywords: ["home", "main", "hero", "sanctuary"],
  },
  {
    name: "Collection Grid",
    path: "/collection",
    icon: Layers,
    iconType: "layers",
    keywords: ["collection", "components", "grid", "gallery"],
  },
  {
    name: "Documentation Specs",
    path: "/docs",
    icon: Code2,
    iconType: "code",
    keywords: ["docs", "documentation", "api", "specs", "code"],
  },
  {
    name: "Releases",
    path: "/releases",
    icon: GitCommitHorizontal,
    iconType: "releases",
    keywords: ["releases", "changelog", "updates", "commits"],
  },
  {
    name: "Privacy Policy",
    path: "/privacy-policy",
    icon: Lock,
    iconType: "lock",
    keywords: ["privacy", "policy", "telemetry", "data", "security"],
  },
  {
    name: "Terms & Conditions",
    path: "/terms-and-conditions",
    icon: Scale,
    iconType: "scale",
    keywords: ["terms", "conditions", "service", "license", "legal"],
  },
  {
    name: "Cookie Policy",
    path: "/cookie-policy",
    icon: Cookie,
    iconType: "cookie",
    keywords: ["cookie", "cookies", "storage", "analytics", "legal"],
  },
];

export const TYPEWRITER_PHRASES = ["Search components or pages..."];
