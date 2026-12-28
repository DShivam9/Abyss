import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import ts from "typescript";

const STUDIO_ONLY_PROPS = new Set(["onLifecycleChange", "onControlChange", "imageSrc"]);

const HEAVY_ENGINE_PACKAGES = new Set(["three", "@react-three/fiber", "@react-three/drei"]);
const MEDIUM_ENGINE_PACKAGES = new Set(["gsap", "motion", "framer-motion", "lenis"]);

const CATEGORY_LABELS = {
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

const INTERACTION_LABELS = {
  scroll: "Scroll",
  hover: "Hover",
  drag: "Drag",
  click: "Click",
  cursor: "Cursor",
};

const SIZING_LABELS = {
  fullscreen: "Fills screen (100vh)",
  contained: "Fits inside its container",
  global: "Full-page overlay",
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

export function formatCategoryLabel(category) {
  if (!category) return "Component";
  return CATEGORY_LABELS[category] || category.charAt(0).toUpperCase() + category.slice(1);
}

export function formatInteractionList(interactions) {
  if (!Array.isArray(interactions) || interactions.length === 0) return "";
  return interactions.map((item) => INTERACTION_LABELS[item] || item).join(", ");
}

export function formatSizingLabel(sizing) {
  if (!sizing) return "Fits inside its container";
  return SIZING_LABELS[sizing] || sizing;
}

export function formatIsoDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso;
  const [, year, monthStr, dayStr] = match;
  const monthIndex = Number(monthStr) - 1;
  const day = Number(dayStr);
  if (monthIndex < 0 || monthIndex > 11 || Number.isNaN(day)) return iso;
  return `${MONTH_NAMES[monthIndex]} ${day}, ${year}`;
}

export function readSiteUrl(rootDir) {
  const constantsPath = path.join(rootDir, "src", "lib", "constants.ts");
  if (fs.existsSync(constantsPath)) {
    const text = fs.readFileSync(constantsPath, "utf8");
    const match = text.match(/export\s+const\s+SITE_URL\s*=\s*["']([^"']+)["']/);
    if (match) return match[1].replace(/\/+$/, "");
  }
  return "https://abssy.vercel.app";
}

function escapeTableCell(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

function extractIndexDefaults(indexPath) {
  const defaults = new Map();
  if (!fs.existsSync(indexPath)) return defaults;

  const source = fs.readFileSync(indexPath, "utf8");
  const sourceFile = ts.createSourceFile(indexPath, source, ts.ScriptTarget.Latest, true);

  function visit(node) {
    if (
      (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node)) &&
      node.parameters.length > 0 &&
      ts.isObjectBindingPattern(node.parameters[0].name)
    ) {
      for (const element of node.parameters[0].name.elements) {
        if (!element.initializer) continue;
        const propName = element.propertyName
          ? element.propertyName.getText(sourceFile)
          : element.name.getText(sourceFile);
        const initText = element.initializer.getText(sourceFile).trim();
        if (initText.length <= 40 && !initText.includes("\n")) {
          defaults.set(propName, initText);
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return defaults;
}

function parseJsDocFromMember(member, sourceFile) {
  const jsDocs = member.jsDoc;
  if (!Array.isArray(jsDocs) || jsDocs.length === 0) {
    return { description: "", defaultTag: undefined, optionsTag: undefined, isContent: false };
  }

  const doc = jsDocs[jsDocs.length - 1];
  let description = "";
  if (typeof doc.comment === "string") {
    description = doc.comment.trim();
  } else if (Array.isArray(doc.comment)) {
    description = doc.comment
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .join("")
      .trim();
  }

  let defaultTag;
  let optionsTag;
  let isContent = false;
  let isInternal = false;

  if (Array.isArray(doc.tags)) {
    for (const tag of doc.tags) {
      const tagName = tag.tagName.getText(sourceFile);
      const commentText =
        typeof tag.comment === "string"
          ? tag.comment.trim()
          : Array.isArray(tag.comment)
            ? tag.comment
                .map((part) => (typeof part.text === "string" ? part.text : ""))
                .join("")
                .trim()
            : "";

      if (tagName === "default" && commentText) {
        defaultTag = commentText;
      } else if (tagName === "options" && commentText) {
        optionsTag = commentText;
      } else if (tagName === "content") {
        isContent = true;
      } else if (tagName === "internal" || tagName === "deprecated") {
        isInternal = true;
      }
    }
  }

  return {
    description: description.replace(/\s+/g, " ").trim(),
    defaultTag,
    optionsTag,
    isContent,
    isInternal,
  };
}

function extractUnionOptions(typeNode, sourceFile) {
  if (!typeNode || !ts.isUnionTypeNode(typeNode)) return undefined;
  const literals = [];
  for (const part of typeNode.types) {
    if (ts.isLiteralTypeNode(part)) {
      if (ts.isStringLiteral(part.literal)) {
        literals.push(part.literal.text);
      } else if (ts.isNumericLiteral(part.literal)) {
        literals.push(part.literal.text);
      }
    } else if (part.kind === ts.SyntaxKind.UndefinedKeyword) {
      continue;
    } else {
      return undefined;
    }
  }
  return literals.length > 0 ? literals.join(", ") : undefined;
}

function formatTypeLabel(typeNode, sourceFile) {
  if (!typeNode) return "unknown";
  const raw = typeNode.getText(sourceFile).replace(/\s+/g, " ").trim();
  if (raw.startsWith("React.CSSProperties")) return "CSSProperties";
  if (raw.length > 48 && ts.isUnionTypeNode(typeNode)) {
    const unionLiterals = extractUnionOptions(typeNode, sourceFile);
    if (unionLiterals) return "string";
  }
  return raw;
}

function formatControlDefault(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") return JSON.stringify(value);
  return String(value);
}

function formatControlOptions(control) {
  if (!control) return undefined;
  if (Array.isArray(control.options) && control.options.length > 0) {
    return control.options.map((opt) => opt.value).join(", ");
  }
  if (control.type === "slider" && control.min !== undefined && control.max !== undefined) {
    const unit = control.unit ? control.unit : "";
    return `${control.min}${unit} to ${control.max}${unit}`;
  }
  if (control.type === "toggle") {
    return "true, false";
  }
  return undefined;
}

export function extractPropsFromConfig(compDir, meta) {
  const configPath = path.join(compDir, "config.ts");
  if (!fs.existsSync(configPath)) return [];

  const source = fs.readFileSync(configPath, "utf8");
  const sourceFile = ts.createSourceFile(configPath, source, ts.ScriptTarget.Latest, true);
  const indexDefaults = extractIndexDefaults(path.join(compDir, "index.tsx"));

  const controlsByKey = new Map();
  if (Array.isArray(meta?.controls)) {
    for (const ctrl of meta.controls) {
      controlsByKey.set(ctrl.key, ctrl);
    }
  }

  const interfacesByName = new Map();
  for (const statement of sourceFile.statements) {
    if (!ts.isInterfaceDeclaration(statement)) continue;
    interfacesByName.set(statement.name.text, statement);
  }

  const preferredName = meta?.name ? `${meta.name}Props` : "";
  let targetInterface = null;

  for (const statement of sourceFile.statements) {
    if (!ts.isInterfaceDeclaration(statement)) continue;
    const isExported = statement.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword);
    if (!isExported) continue;
    const name = statement.name.text;
    if (name === preferredName) {
      targetInterface = statement;
      break;
    }
    if (!targetInterface && name.endsWith("Props")) {
      targetInterface = statement;
    }
  }

  if (!targetInterface) return [];

  // Collect direct + inherited interface members (same-file extends)
  const membersToInspect = [];
  const seenKeys = new Set();
  const visitedInterfaces = new Set();

  function collectInterfaceMembers(iface) {
    if (!iface || visitedInterfaces.has(iface.name.text)) return;
    visitedInterfaces.add(iface.name.text);
    for (const member of iface.members) {
      if (!ts.isPropertySignature(member) || !member.name) continue;
      const key = member.name.getText(sourceFile).replace(/^["']|["']$/g, "");
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      membersToInspect.push(member);
    }
    if (Array.isArray(iface.heritageClauses)) {
      for (const clause of iface.heritageClauses) {
        for (const expr of clause.types) {
          const baseName = expr.expression.getText(sourceFile).trim();
          const baseIface = interfacesByName.get(baseName);
          if (baseIface) collectInterfaceMembers(baseIface);
        }
      }
    }
  }

  collectInterfaceMembers(targetInterface);

  const extracted = [];

  for (const member of membersToInspect) {
    const key = member.name.getText(sourceFile).replace(/^["']|["']$/g, "");
    if (STUDIO_ONLY_PROPS.has(key)) continue;

    const required = !member.questionToken;
    const jsDoc = parseJsDocFromMember(member, sourceFile);
    if (jsDoc.isInternal) continue;
    const control = controlsByKey.get(key);

    const typeLabel = formatTypeLabel(member.type, sourceFile);
    const unionOptions = extractUnionOptions(member.type, sourceFile);
    const optionsLabel = jsDoc.optionsTag || unionOptions || formatControlOptions(control);

    const defaultValue =
      jsDoc.defaultTag ||
      formatControlDefault(control?.default) ||
      indexDefaults.get(key) ||
      undefined;

    const description = jsDoc.description || "";

    const propDoc = {
      key,
      required,
      typeLabel,
      description,
    };

    if (optionsLabel) propDoc.optionsLabel = optionsLabel;
    if (defaultValue !== undefined) propDoc.defaultValue = defaultValue;
    if (jsDoc.isContent) propDoc.isContent = true;

    extracted.push(propDoc);
  }

  const requiredProps = extracted.filter((prop) => prop.required);
  const optionalProps = extracted.filter((prop) => !prop.required);
  return [...requiredProps, ...optionalProps];
}

export function measureBundleWeight(bundledFiles, peerDependencies = {}) {
  const combinedSource = bundledFiles.map((file) => file.content).join("\n");
  const gzipped = zlib.gzipSync(Buffer.from(combinedSource, "utf8"));
  const componentGzipKb = Number((gzipped.length / 1024).toFixed(1));

  const peerNames = Object.keys(peerDependencies || {});
  const heavyPeers = peerNames.filter((pkg) => HEAVY_ENGINE_PACKAGES.has(pkg));
  const mediumPeers = peerNames.filter((pkg) => MEDIUM_ENGINE_PACKAGES.has(pkg));

  let label = "light";
  if (componentGzipKb > 50 || heavyPeers.length > 0) {
    label = "heavy";
  } else if (componentGzipKb >= 15 || mediumPeers.length > 0) {
    label = "medium";
  }

  return {
    componentGzipKb,
    label,
    heavyPeers,
  };
}

function formatWeightSummary(bundleWeight) {
  if (!bundleWeight) return "Light";
  const level = bundleWeight.label.charAt(0).toUpperCase() + bundleWeight.label.slice(1);
  const peerSuffix =
    bundleWeight.heavyPeers.length > 0 ? ` + ${bundleWeight.heavyPeers.join(", ")}` : "";
  return `${level} (${bundleWeight.componentGzipKb} KB gzip${peerSuffix})`;
}

function buildQuickUsageSnippet(slug, meta, props) {
  const componentName = meta.name || meta.label?.replace(/\s+/g, "") || "Component";
  const sizing = meta.sizing || "contained";
  const requiredProps = props.filter((prop) => prop.required);

  let jsxTag = `<${componentName} />`;
  if (requiredProps.length > 0) {
    const propLines = requiredProps.map((prop) => `        ${prop.key}={/* ${prop.typeLabel} */}`);
    jsxTag = `<${componentName}\n${propLines.join("\n")}\n      />`;
  }

  const wrapperClass =
    sizing === "fullscreen"
      ? 'style={{ height: "100vh", width: "100%" }}'
      : sizing === "global"
        ? ""
        : 'style={{ minHeight: "480px", width: "100%" }}';

  const body =
    sizing === "global"
      ? `  return ${jsxTag};`
      : `  return (\n    <section ${wrapperClass}>\n      ${jsxTag}\n    </section>\n  );`;

  return [
    `import { ${componentName} } from "@/components/${slug}";`,
    "",
    "export default function Example() {",
    body,
    "}",
  ].join("\n");
}

export function compileComponentMarkdown({ slug, meta, props, bundleWeight, siteUrl }) {
  const lines = [];
  const label = meta.label || meta.name || slug;
  const subtitle = meta.subtitle || "";
  const categoryLabel = formatCategoryLabel(meta.category);
  const interactionsLabel = formatInteractionList(meta.interactions);
  const intro = meta.intro || "";
  const peers = meta.peerDependencies || {};
  const peerEntries = Object.entries(peers);
  const dependencyNotes = meta.dependencyNotes || {};

  const sortedUpdates = Array.isArray(meta.updates)
    ? [...meta.updates].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    : [];
  const latestUpdateDate = sortedUpdates[0]?.date;

  lines.push("<!-- AUTO-GENERATED FROM meta.ts & config.ts. DO NOT EDIT DIRECTLY. -->");
  lines.push("");
  lines.push(`# ${label}`);
  lines.push("");

  const metaParts = [];
  if (subtitle) metaParts.push(subtitle);
  metaParts.push(`Category: ${categoryLabel}`);
  if (interactionsLabel) metaParts.push(`Interaction: ${interactionsLabel}`);
  if (meta.added) metaParts.push(`Added ${formatIsoDate(meta.added)}`);
  if (latestUpdateDate) metaParts.push(`Updated ${formatIsoDate(latestUpdateDate)}`);
  lines.push(`> ${metaParts.join(" · ")}`);
  lines.push("");

  if (intro) {
    lines.push(intro.trim());
    lines.push("");
  }

  // At a Glance
  lines.push("## At a Glance");
  lines.push("");
  lines.push("| Property | Value |");
  lines.push("| --- | --- |");
  lines.push(`| Category | ${escapeTableCell(categoryLabel)} |`);
  if (interactionsLabel) {
    lines.push(`| Interaction Type | ${escapeTableCell(interactionsLabel)} |`);
  }
  lines.push(`| Layout Size | ${escapeTableCell(formatSizingLabel(meta.sizing))} |`);
  if (meta.touch) {
    lines.push(`| Touch Support | ${escapeTableCell(meta.touch)} |`);
  }
  if (meta.accessibility?.reducedMotion) {
    lines.push(`| Reduced Motion | ${escapeTableCell(meta.accessibility.reducedMotion)} |`);
  }
  lines.push(`| Page Weight | ${escapeTableCell(formatWeightSummary(bundleWeight))} |`);
  lines.push(
    `| External Packages | ${
      peerEntries.length > 0
        ? escapeTableCell(peerEntries.map(([pkg, ver]) => `\`${pkg}\` (${ver})`).join(", "))
        : "None (React only)"
    } |`,
  );
  lines.push("");

  // Install
  lines.push("## Install");
  lines.push("");
  lines.push("```bash");
  lines.push(`npx shadcn@latest add ${siteUrl}/r/${slug}.json`);
  lines.push("```");
  lines.push("");

  if (peerEntries.length > 0) {
    lines.push("| Package | Version | Why it is needed |");
    lines.push("| --- | --- | --- |");
    for (const [pkg, version] of peerEntries) {
      const note = dependencyNotes[pkg] || "Required peer dependency";
      lines.push(
        `| \`${escapeTableCell(pkg)}\` | \`${escapeTableCell(version)}\` | ${escapeTableCell(note)} |`,
      );
    }
    lines.push("");
  } else {
    lines.push("No extra packages needed.");
    lines.push("");
  }

  // Quick Usage
  lines.push("## Quick Usage");
  lines.push("");
  lines.push("```tsx");
  lines.push(buildQuickUsageSnippet(slug, meta, props));
  lines.push("```");
  lines.push("");

  // When to Use
  const goodFor = Array.isArray(meta.goodFor) ? meta.goodFor : [];

  if (goodFor.length > 0) {
    lines.push("## When to Use");
    lines.push("");
    lines.push("**Good for:**");
    for (const item of goodFor) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }

  // Settings (Props)
  if (props.length > 0) {
    lines.push("## Settings (Props)");
    lines.push("");
    lines.push("| Setting | Required | Default | Options | What it does |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const prop of props) {
      const req = prop.required ? "Yes" : "No";
      const def =
        prop.defaultValue !== undefined ? `\`${escapeTableCell(prop.defaultValue)}\`` : "—";
      const opts = prop.optionsLabel
        ? escapeTableCell(prop.optionsLabel)
        : `\`${escapeTableCell(prop.typeLabel)}\``;
      const desc = prop.description ? escapeTableCell(prop.description) : "—";
      lines.push(`| \`${escapeTableCell(prop.key)}\` | ${req} | ${def} | ${opts} | ${desc} |`);
    }
    lines.push("");
  }

  // Good to Know
  if (Array.isArray(meta.goodToKnow) && meta.goodToKnow.length > 0) {
    lines.push("## Good to Know");
    lines.push("");
    for (const tip of meta.goodToKnow) {
      lines.push(`- ${tip}`);
    }
    lines.push("");
  }

  // Speed & Accessibility
  if (meta.performance || meta.accessibility || bundleWeight) {
    lines.push("## Speed & Accessibility");
    lines.push("");
    lines.push("| Check | Details |");
    lines.push("| --- | --- |");
    lines.push(`| Page weight | ${escapeTableCell(formatWeightSummary(bundleWeight))} |`);
    if (meta.performance) {
      lines.push(
        `| Off-screen pause | ${meta.performance.pausesOffscreen ? "Automatic (pauses off-screen and on hidden tabs)" : "No"} |`,
      );
      const loadLabel =
        meta.performance.phoneLoad.charAt(0).toUpperCase() + meta.performance.phoneLoad.slice(1);
      lines.push(`| Phone load | ${escapeTableCell(loadLabel)} |`);
    }
    if (meta.accessibility) {
      lines.push(`| Reduced motion | ${escapeTableCell(meta.accessibility.reducedMotion)} |`);
      lines.push(`| Keyboard | ${escapeTableCell(meta.accessibility.keyboard)} |`);
      lines.push(`| Screen reader | ${escapeTableCell(meta.accessibility.screenReader)} |`);
    }
    lines.push("");
  }

  // How It Works
  const howItWorks = Array.isArray(meta.howItWorks) ? meta.howItWorks : [];

  if (howItWorks.length > 0) {
    lines.push("## How It Works");
    lines.push("");
    for (const bullet of howItWorks) {
      lines.push(`- ${bullet}`);
    }
    lines.push("");
  }

  // Inspired From
  if (meta.credit && meta.credit.name) {
    lines.push("## Inspired From");
    lines.push("");
    const creditLabel = meta.credit.url
      ? `[${meta.credit.name}](${meta.credit.url})`
      : meta.credit.name;
    const creditNote = meta.credit.note ? `: ${meta.credit.note}` : "";
    lines.push(`- ${creditLabel}${creditNote}`);
    lines.push("");
  }

  // Changelog (strictly last)
  if (sortedUpdates.length > 0) {
    lines.push("## Changelog");
    lines.push("");
    for (const entry of sortedUpdates) {
      const breakingBadge = entry.breaking ? " **[Breaking]**" : "";
      lines.push(`- **${formatIsoDate(entry.date)}:**${breakingBadge} ${entry.note}`);
    }
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function compileLlmsTxt(orderedComponents, siteUrl) {
  const lines = [
    "# Component Library — AI Agent Catalog",
    "",
    "> Auto-generated index of all standalone React components. Each component has a single-source-of-truth Markdown reference and a shadcn-compatible registry JSON.",
    "",
    "## Install Any Component",
    "",
    "```bash",
    `npx shadcn@latest add ${siteUrl}/r/<slug>.json`,
    "```",
    "",
    "## Components",
    "",
  ];

  for (const { slug, meta } of orderedComponents) {
    const label = meta.label || meta.name || slug;
    const subtitle = meta.subtitle ? ` (${meta.subtitle})` : "";
    const intro = (meta.intro || "").replace(/\s+/g, " ").trim();
    lines.push(`- **${label}**${subtitle}`);
    lines.push(`  - Docs: ${siteUrl}/components/${slug}/docs.md`);
    lines.push(`  - Registry: ${siteUrl}/r/${slug}.json`);
    if (intro) {
      lines.push(`  - Summary: ${intro}`);
    }
  }

  lines.push("");
  return lines.join("\n");
}
