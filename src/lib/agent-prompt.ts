import type { ComponentDetail } from "@/lib/registry/types";

interface BuildAgentPromptParams {
  component: ComponentDetail;
  cliCommand: string;
  usageSnippet: string;
}

function toPascalCase(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function getSizingHint(sizing?: string): string {
  if (sizing === "fullscreen") {
    return "Render inside a full-viewport container (`width: 100%; height: 100vh`).";
  }
  if (sizing === "global") {
    return "Mount once near the root layout so it overlays the viewport cleanly.";
  }
  return "Render inside a container with an explicit width and height.";
}

/**
 * Single centralized AI Agent install prompt template.
 * Scales automatically across all components using each component's meta.ts fields.
 */
export function buildAgentInstallPrompt({
  component,
  cliCommand,
  usageSnippet,
}: BuildAgentPromptParams): string {
  const componentName = component.name || toPascalCase(component.slug);
  const peerDeps = Object.keys(component.peerDependencies ?? {});
  const depsLine =
    peerDeps.length > 0
      ? `Ensure these peer dependencies are installed: \`${peerDeps.join("`, `")}\`.`
      : "No extra npm peer dependencies required.";

  return [
    `Install and integrate the \`${componentName}\` React component into my project.`,
    "",
    "1. Run this command to add the standalone component files:",
    "```bash",
    cliCommand,
    "```",
    "",
    `2. ${depsLine}`,
    `3. ${getSizingHint(component.sizing)}`,
    "4. Wire it up with these settings and replace placeholder media/copy with my project content:",
    "```tsx",
    usageSnippet,
    "```",
  ].join("\n");
}
