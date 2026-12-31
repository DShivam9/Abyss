"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

import { buildAgentInstallPrompt } from "@/lib/agent-prompt";
import { SITE_URL } from "@/lib/constants";
import type { ComponentDetail, ControlConfig } from "@/lib/registry/types";
import { buildZipBlob } from "@/lib/zip";
import {
  AnimatedFolderDownIcon,
  AnimatedSparklesIcon,
  StrokeCheckIcon,
} from "@/site/ui/AnimatedIcons";
import type { CodeTabOption } from "@/site/ui/CodeBlock";
import { CopyButton } from "@/site/ui/CopyButton";

import { SpecimenInfoSheet } from "./info/SpecimenInfoSheet";

import type { StudioPanelMode } from "./SpecimenRail";

interface StudioInspectorProps {
  component: ComponentDetail;
  controls: readonly ControlConfig[];
  controlValues: Record<string, string | number | boolean>;
  activePanel: Exclude<StudioPanelMode, null>;
  isOpen: boolean;
  onDismissCode: () => void;
  onClose: () => void;
}

function toPascalCase(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function formatPropValue(value: number | boolean | string): string {
  if (typeof value === "string") return JSON.stringify(value);
  return `{${String(value)}}`;
}

function buildUsageSnippet(
  component: ComponentDetail,
  controlValues: Record<string, string | number | boolean>,
): string {
  const componentName = component.name || toPascalCase(component.slug);
  const changedProps = (component.controls ?? [])
    .filter((ctrl) => ctrl.key in controlValues && controlValues[ctrl.key] !== ctrl.default)
    .map((ctrl) => `  ${ctrl.key}=${formatPropValue(controlValues[ctrl.key])}`);

  const jsx =
    changedProps.length > 0
      ? `<${componentName}\n${changedProps.join("\n")}\n/>`
      : `<${componentName} />`;

  return `import { ${componentName} } from "@/components/${component.slug}";\n\nexport default function Example() {\n  return ${jsx};\n}`;
}

export function StudioInspector({
  component,
  controls: _controls,
  controlValues,
  activePanel,
  isOpen,
  onDismissCode,
  onClose: _onClose,
}: StudioInspectorProps) {
  void _controls;
  void _onClose;

  const [source, setSource] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [bundledFiles, setBundledFiles] = useState<Array<{ name: string; content: string }>>([]);
  const [glslSource, setGlslSource] = useState<string | null>(null);
  const [glslHtml, setGlslHtml] = useState<string | null>(null);
  const [markdownDocs, setMarkdownDocs] = useState<string>("");
  const [loadingSource, setLoadingSource] = useState(false);
  const [codeTab, setCodeTab] = useState<"tsx" | "glsl">("tsx");
  const [downloadedCode, setDownloadedCode] = useState(false);
  const [copiedAiCode, setCopiedAiCode] = useState(false);
  const [isDraggingPlate, setIsDraggingPlate] = useState(false);

  const infoScrollRef = useRef<HTMLDivElement>(null);
  const codeScrollRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);

  const isCodeOpen = isOpen && activePanel === "code";

  useEffect(() => {
    infoScrollRef.current?.scrollTo({ top: 0 });
  }, [component.slug]);

  useEffect(() => {
    codeScrollRef.current?.scrollTo({ top: 0 });
  }, [component.slug, codeTab]);

  // Reset any inline drag transform when code plate state settles
  useEffect(() => {
    if (isCodeOpen && plateRef.current) {
      plateRef.current.style.transform = "";
    }
  }, [isCodeOpen]);

  useEffect(() => {
    setSource(null);
    setHtml(null);
    setBundledFiles([]);
    setGlslSource(null);
    setGlslHtml(null);
    setMarkdownDocs("");
    setCodeTab("tsx");
  }, [component.slug]);

  // Load generated source, Shiki HTML, and Markdown docs lazily when inspector opens
  useEffect(() => {
    if (!isOpen || !component.slug || source !== null) return;
    let cancelled = false;
    setLoadingSource(true);
    import(`@/lib/registry/sources/${component.slug}`)
      .then((mod) => {
        if (cancelled) return;
        setSource(mod.source || "// Source not available");
        setHtml(mod.html || null);
        setBundledFiles(Array.isArray(mod.files) ? mod.files : []);
        setGlslSource(mod.glslSource || null);
        setGlslHtml(mod.glslHtml || null);
        setMarkdownDocs(mod.markdownDocs || "");
      })
      .catch(() => {
        if (cancelled) return;
        setSource("// Source not available");
        setHtml(null);
        setGlslSource(null);
        setGlslHtml(null);
        setMarkdownDocs("");
      })
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, component.slug, source]);

  const registryUrl = `${SITE_URL}/r/${component.slug}.json`;
  const installTabs: readonly CodeTabOption[] = useMemo(
    () => [
      { id: "npm", label: "npm", code: `npx shadcn@latest add ${registryUrl}` },
      { id: "pnpm", label: "pnpm", code: `pnpm dlx shadcn@latest add ${registryUrl}` },
      { id: "yarn", label: "yarn", code: `yarn dlx shadcn@latest add ${registryUrl}` },
      { id: "bun", label: "bun", code: `bunx --bun shadcn@latest add ${registryUrl}` },
    ],
    [registryUrl],
  );

  const usageSnippet = useMemo(
    () => buildUsageSnippet(component, controlValues),
    [component, controlValues],
  );

  const agentPrompt = useMemo(
    () =>
      buildAgentInstallPrompt({
        component,
        cliCommand: installTabs[0].code,
        usageSnippet,
      }),
    [component, installTabs, usageSnippet],
  );

  const activeCodeText = codeTab === "glsl" && glslSource ? glslSource : source;
  const activeCodeHtml = codeTab === "glsl" && glslHtml ? glslHtml : html;
  const activeFilename = codeTab === "glsl" ? "shader.glsl" : `${component.slug}.tsx`;

  const handleCopyAiCode = () => {
    if (!agentPrompt || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(agentPrompt)
      .then(() => {
        setCopiedAiCode(true);
        window.setTimeout(() => setCopiedAiCode(false), 1800);
      })
      .catch(() => setCopiedAiCode(false));
  };

  const handleDownloadZip = () => {
    const entries = bundledFiles.map((file) => ({
      path: `${component.slug}/${file.name}`,
      content: file.content,
    }));
    if (entries.length === 0 && source) {
      entries.push({ path: `${component.slug}/index.tsx`, content: source });
    }
    if (markdownDocs) {
      entries.push({ path: `${component.slug}/README.md`, content: markdownDocs });
    }
    if (entries.length === 0) return;

    const blob = buildZipBlob(entries);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${component.slug}.zip`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadedCode(true);
    window.setTimeout(() => setDownloadedCode(false), 1800);
  };

  const handlePlateDismissPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !isCodeOpen) return;
    const plate = plateRef.current;
    if (!plate) return;

    event.preventDefault();
    const targetEl = event.currentTarget;
    try {
      targetEl.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without active pointer id
    }
    setIsDraggingPlate(true);

    const startX = event.clientX;
    let lastX = startX;
    let lastT = performance.now();
    let vx = 0;
    let currentDx = 0;
    let didDrag = false;

    const onMove = (moveEvent: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(4, now - lastT);
      const rawDx = moveEvent.clientX - startX;
      if (Math.abs(rawDx) > 4) didDrag = true;
      const instVx = (moveEvent.clientX - lastX) / dt;
      vx = vx * 0.55 + instVx * 0.45;
      lastX = moveEvent.clientX;
      lastT = now;

      // Soft rubber-band right; smooth 1:1 physical slide left revealing Info underneath
      currentDx = rawDx > 0 ? Math.min(10, rawDx * 0.12) : rawDx;
      plate.style.transform = `translate3d(${currentDx.toFixed(1)}px, 0, 0)`;
    };

    const finishDrag = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);

      // Effortless dismiss on click, gentle nudge (-52px), or light flick (-0.22 px/ms)
      const shouldDismiss = !didDrag || currentDx < -52 || (vx < -0.22 && currentDx < -16);
      setIsDraggingPlate(false);

      if (shouldDismiss) {
        plate.classList.remove("is-dragging");
        onDismissCode();
        // Force style flush so CSS ease-out continues seamlessly from currentDx to off-screen
        void plate.offsetWidth;
        plate.style.transform = "";
      } else {
        plate.classList.remove("is-dragging");
        void plate.offsetWidth;
        plate.style.transform = "";
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  };

  return (
    <aside
      className={`studio-inspector ${isOpen ? "is-open" : ""}`}
      aria-label="Component Inspector"
      aria-hidden={!isOpen}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      {/* Base Layer: Info Sheet stays persistently mounted underneath */}
      <div className="studio-inspector-surface">
        <div ref={infoScrollRef} className="studio-inspector-body is-info">
          <SpecimenInfoSheet
            component={component}
            installTabs={installTabs}
            tunedUsageSnippet={usageSnippet}
            agentPrompt={agentPrompt}
            markdownDocs={markdownDocs}
          />
        </div>
      </div>

      {/* Top Overlay Layer: Matte Code Plate slides in over Info & peels left to reveal Info */}
      <div
        ref={plateRef}
        className={`studio-code-plate-overlay ${isCodeOpen ? "is-open" : ""} ${isDraggingPlate ? "is-dragging" : ""}`}
        aria-hidden={!isCodeOpen}
      >
        <div
          className="studio-code-dismiss-handle"
          role="button"
          tabIndex={isCodeOpen ? 0 : -1}
          aria-label="Click or drag left to return to info"
          title="Drag left to close"
          onPointerDown={handlePlateDismissPointerDown}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onDismissCode();
            }
          }}
        >
          <span className="studio-code-notch-pill" aria-hidden="true" />
        </div>

        {/* Floating top pill inside Code plate */}
        <div className="studio-code-pill">
          <div className="studio-code-tabs">
            <button
              type="button"
              className={`studio-code-file-btn ${codeTab === "tsx" ? "is-active" : ""}`}
              onClick={() => setCodeTab("tsx")}
            >
              {component.slug}.tsx
            </button>
            {glslSource && (
              <button
                type="button"
                className={`studio-code-file-btn ${codeTab === "glsl" ? "is-active" : ""}`}
                onClick={() => setCodeTab("glsl")}
              >
                shader.glsl
              </button>
            )}
          </div>

          <span className="studio-code-pill-sep" aria-hidden="true" />

          <div className="studio-code-topbar-actions">
            <button
              type="button"
              className={`studio-code-ai-btn ${copiedAiCode ? "is-done" : ""}`}
              onClick={handleCopyAiCode}
              aria-label="Copy AI install prompt"
              title="Copy AI install prompt with current settings"
            >
              {copiedAiCode ? <StrokeCheckIcon size={13} /> : <AnimatedSparklesIcon size={13} />}
              <span>{copiedAiCode ? "Copied" : "Copy for AI"}</span>
            </button>

            {activeCodeText && (
              <>
                <button
                  type="button"
                  className={`studio-code-dl-btn ${downloadedCode ? "is-done" : ""}`}
                  onClick={handleDownloadZip}
                  aria-label={`Download ${component.slug}.zip`}
                  title={downloadedCode ? "Downloaded ZIP" : `Download ${component.slug}.zip`}
                >
                  {downloadedCode ? (
                    <StrokeCheckIcon size={13.5} />
                  ) : (
                    <AnimatedFolderDownIcon size={14.5} />
                  )}
                </button>
                <CopyButton text={activeCodeText} ariaLabel={`Copy ${activeFilename}`} />
              </>
            )}
          </div>
        </div>

        <div ref={codeScrollRef} className="studio-inspector-body is-code">
          {loadingSource ? (
            <div className="studio-code-loading">Loading source…</div>
          ) : activeCodeHtml ? (
            <div
              className="studio-code-block studio-shiki-wrap"
              dangerouslySetInnerHTML={{ __html: activeCodeHtml }}
            />
          ) : (
            <pre className="studio-code-block">
              <code>{activeCodeText || "// Source unavailable"}</code>
            </pre>
          )}
        </div>
      </div>
    </aside>
  );
}
