import React from "react";
import {
  CircleDashed,
  Cookie,
  GitCommitHorizontal,
  GitPullRequest,
  LayoutGrid,
  Moon,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";

import { SEARCH_INDEX } from "@/lib/registry/search-index";
import { AnimatedScrollIcon } from "@/site/ui/AnimatedIcons";

export type CommandItem = {
  id: string;
  title: string;
  category: "Pages" | "Policies" | "Theme" | "Components";
  action: () => void;
  icon: React.ReactNode;
  actionHint: string;
  slug?: string;
  isStatic?: boolean;
};

interface BuildDockCommandsParams {
  navigateTo: (path: string) => void;
  toggleTheme: (target: "dark" | "light") => void;
}

const COMPONENT_ICON = <CircleDashed size={18} strokeWidth={1.75} aria-hidden="true" />;

export function buildDockCommands({
  navigateTo,
  toggleTheme,
}: BuildDockCommandsParams): CommandItem[] {
  const pages: CommandItem[] = [
    {
      id: "page-collection",
      title: "Collection",
      category: "Pages",
      action: () => navigateTo("/collection"),
      actionHint: "Open",
      icon: <LayoutGrid size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
    {
      id: "page-releases",
      title: "Releases",
      category: "Pages",
      action: () => navigateTo("/releases"),
      actionHint: "Open",
      icon: <GitCommitHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
    {
      id: "page-docs",
      title: "Docs",
      category: "Pages",
      action: () => navigateTo("/docs"),
      actionHint: "Open",
      icon: <AnimatedScrollIcon size={18} />,
    },
    {
      id: "page-drops",
      title: "Drops",
      category: "Pages",
      isStatic: true,
      action: () => {},
      actionHint: "Soon",
      icon: <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
    {
      id: "page-contribute",
      title: "Contribute",
      category: "Pages",
      isStatic: true,
      action: () => {},
      actionHint: "Soon",
      icon: <GitPullRequest size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
  ];

  const policies: CommandItem[] = [
    {
      id: "policy-privacy",
      title: "Privacy Policy",
      category: "Policies",
      action: () => navigateTo("/privacy-policy"),
      actionHint: "Open",
      icon: <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
    {
      id: "policy-terms",
      title: "Terms & Conditions",
      category: "Policies",
      action: () => navigateTo("/terms-and-conditions"),
      actionHint: "Open",
      icon: <Scale size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
    {
      id: "policy-cookies",
      title: "Cookie Policy",
      category: "Policies",
      action: () => navigateTo("/cookie-policy"),
      actionHint: "Open",
      icon: <Cookie size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
  ];

  const themeActions: CommandItem[] = [
    {
      id: "theme-dark",
      title: "Dark Theme",
      category: "Theme",
      action: () => toggleTheme("dark"),
      actionHint: "Apply",
      icon: <Moon size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
    {
      id: "theme-light",
      title: "Light Theme",
      category: "Theme",
      action: () => toggleTheme("light"),
      actionHint: "Apply",
      icon: <Sun size={18} strokeWidth={1.75} aria-hidden="true" />,
    },
  ];

  const components: CommandItem[] = SEARCH_INDEX.map((c) => ({
    id: `comp-${c.slug}`,
    title: c.label,
    slug: c.slug,
    category: "Components",
    action: () => navigateTo(`/components/${c.slug}`),
    actionHint: "View",
    icon: COMPONENT_ICON,
  }));

  return [...pages, ...policies, ...themeActions, ...components];
}
