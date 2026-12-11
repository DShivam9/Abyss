import { SITE_URL } from "@/lib/constants";
import type { ComponentDetail } from "@/lib/registry/types";

export type AgentLaunchTarget = "claude" | "chatgpt";

export const CATALOG_AGENT_PROMPT = `Browse the Abyss component catalog at ${SITE_URL}/llms.txt and help me pick, install, and customize a React animation component for my project.`;

/**
 * Builds a direct web chat launch URL for Claude or ChatGPT.
 */
export function buildAgentLaunchUrl(target: AgentLaunchTarget, prompt: string): string {
  const encoded = encodeURIComponent(prompt.trim());
  if (target === "claude") {
    return `https://claude.ai/new?q=${encoded}`;
  }
  return `https://chatgpt.com/?q=${encoded}`;
}

export interface BuildAgentPromptParams {
  component: ComponentDetail;
  cliCommand: string;
  usageSnippet: string;
}

function getSizingLabel(sizing?: string): string {
  if (sizing === "fullscreen") return "Full-screen section";
  if (sizing === "global") return "Full-page overlay";
  return "Contained section";
}

function getSizingRule(sizing?: string): string {
  if (sizing === "fullscreen") {
    return "Put it in a container with an explicit full height (`height: 100vh`).";
  }
  if (sizing === "global") {
    return "Mount it once near your root layout so it overlays the viewport cleanly.";
  }
  return "Put it in a container with a defined width and height.";
}

/**
 * Builds the minimal working JSX snippet using only required props from AST extraction.
 */
export function buildMinimalUsageSnippet(component: ComponentDetail): string {
  const componentName =
    component.name ||
    component.slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("");

  const requiredProps = (component.props ?? []).filter((prop) => prop.required);
  const importLine = `import { ${componentName} } from "@/components/${component.slug}";`;

  if (requiredProps.length === 0) {
    return `${importLine}\n\n<${componentName} />`;
  }

  const propLines = requiredProps.map((prop) => `  ${prop.key}={/* ${prop.typeLabel} */}`);
  return `${importLine}\n\n<${componentName}\n${propLines.join("\n")}\n/>`;
}

/**
 * Single centralized AI Agent install prompt template.
 * Reads authored `meta.ts` facts, AST `@content` props, and live tuned playground JSX.
 */
export function buildAgentInstallPrompt({
  component,
  cliCommand,
  usageSnippet,
}: BuildAgentPromptParams): string {
  const label = component.label || component.name || component.slug;
  const intro = (component.intro || "").trim();
  const peerDeps = Object.keys(component.peerDependencies ?? {});
  const peerList = peerDeps.map((pkg) => `\`${pkg}\``).join(", ");
  const registryUrl = `${SITE_URL}/r/${component.slug}.json`;
  const docsUrl = `${SITE_URL}/components/${component.slug}/docs.md`;
  const isHeavy = component.bundleWeight?.label === "heavy";
  const contentProps = (component.props ?? []).filter((prop) => prop.isContent);
  const goodToKnow = (component.goodToKnow ?? []).filter((item) => item.trim().length > 0);

  const sections: string[] = [
    `Add the "${label}" component to my React project.`,
    "If I haven't told you which page to put it on, ask me before editing any page.",
  ];

  // What it is
  const whatLines: string[] = ["", "## What it is"];
  if (intro) whatLines.push(intro);
  whatLines.push(
    peerDeps.length > 0
      ? `${getSizingLabel(component.sizing)}. Uses ${peerList}.`
      : `${getSizingLabel(component.sizing)}. Uses standard React only.`,
  );
  sections.push(whatLines.join("\n"));

  // Install + no-components.json fallback
  const installSuffix =
    peerDeps.length > 0
      ? `This adds the files to \`components/${component.slug}/\` and installs ${peerList}.`
      : `This adds the files to \`components/${component.slug}/\`.`;
  const fallbackInstall = peerDeps.length > 0 ? `, then install ${peerList}` : "";

  sections.push(
    [
      "",
      "## Install",
      "Run:",
      "```bash",
      cliCommand,
      "```",
      installSuffix,
      `If this project has no \`components.json\`, don't run \`shadcn init\`. Instead, fetch \`${registryUrl}\`, write each entry in \`files\` to its \`target\` path${fallbackInstall}.`,
    ].join("\n"),
  );

  // Use it
  const useLines: string[] = [
    "",
    "## Use it",
    "```tsx",
    usageSnippet,
    "```",
    "- I tuned these settings in the live preview. Keep these values verbatim.",
    `- ${getSizingRule(component.sizing)}`,
  ];
  if (isHeavy) {
    useLines.push(
      "- This component is heavy. If it sits below the first screen, lazy-load it (in Next.js: `next/dynamic`) so the page opens faster.",
    );
  }
  sections.push(useLines.join("\n"));

  // My content (from @content JSDoc props)
  if (contentProps.length > 0) {
    const contentLines = ["", "## My content"];
    for (const prop of contentProps) {
      const desc = prop.description ? ` ${prop.description}` : "";
      contentLines.push(
        `- \`${prop.key}\` (\`${prop.typeLabel}\`):${desc} Wire real content from my project; if none exists, keep the demo content and tell me.`,
      );
    }
    sections.push(contentLines.join("\n"));
  }

  // Rules
  sections.push(
    [
      "",
      "## Rules",
      `- Don't change files inside \`components/${component.slug}/\` unless I ask.`,
      "- Don't add other animation or 3D libraries.",
      "- Keep the reduced-motion behavior working.",
    ].join("\n"),
  );

  // Watch out for
  if (goodToKnow.length > 0) {
    const watchLines = ["", "## Watch out for"];
    for (const note of goodToKnow) {
      watchLines.push(`- ${note}`);
    }
    sections.push(watchLines.join("\n"));
  }

  // Full docs reference + finish check
  sections.push(
    [
      "",
      "## Full reference",
      `Read ${docsUrl} if you need the full settings table or accessibility details.`,
      "",
      "## When you're done",
      "Start the dev server, open the page, and confirm it renders with no console errors. Tell me which file you changed.",
    ].join("\n"),
  );

  return sections.join("\n");
}
