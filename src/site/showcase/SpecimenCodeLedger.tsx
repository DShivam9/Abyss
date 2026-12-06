"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Check, Copy, Sparkles, X } from "lucide-react";

import { buildAgentInstallPrompt } from "@/lib/agent-prompt";
import { SITE_URL } from "@/lib/constants";
import type { ComponentDetail } from "@/lib/registry/types";

interface SpecimenCodeLedgerProps {
  component: ComponentDetail;
  controlValues?: Record<string, number | boolean | string>;
  isOpen: boolean;
  onClose: () => void;
}

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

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
  controlValues?: Record<string, number | boolean | string>,
): string {
  const componentName = component.name || toPascalCase(component.slug);
  const controls = component.controls ?? [];

  // Only print props that differ from defaults so the snippet stays concise
  const changedProps = controls
    .filter((control) => {
      if (!controlValues || !(control.key in controlValues)) return false;
      return controlValues[control.key] !== control.default;
    })
    .map((control) => `  ${control.key}=${formatPropValue(controlValues![control.key])}`);

  const jsxElement =
    changedProps.length > 0
      ? `<${componentName}\n${changedProps.join("\n")}\n/>`
      : `<${componentName} />`;

  return `import { ${componentName} } from "@/components/${component.slug}";\n\nexport default function Example() {\n  return ${jsxElement};\n}`;
}

// ponytail: right-click drag-to-pan for wide code blocks without scrollbars
function DraggableCodeArea({
  children,
  className = "code-container",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);

  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button === 2) {
      event.preventDefault();
      isDraggingRef.current = true;
      startXRef.current = event.clientX;
      if (containerRef.current) {
        startScrollLeftRef.current = containerRef.current.scrollLeft;
      }
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
    }
  };

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!isDraggingRef.current || !containerRef.current) return;
      const deltaX = event.clientX - startXRef.current;
      containerRef.current.scrollLeft = startScrollLeftRef.current - deltaX;
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const handleWheel = (event: React.WheelEvent) => {
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.stopPropagation();
    }
  };

  return (
    <div
      ref={containerRef}
      className={className}
      onMouseDown={handleMouseDown}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      onWheel={handleWheel}
    >
      {children}
    </div>
  );
}

export function SpecimenCodeLedger({
  component,
  controlValues,
  isOpen,
  onClose,
}: SpecimenCodeLedgerProps) {
  const [pkgManager, setPkgManager] = useState<PackageManager>("npm");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [glslSource, setGlslSource] = useState<string | null>(null);
  const [glslHtml, setGlslHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = bodyRef.current;
    if (!element) return;

    const onScroll = () => {
      setShowScrollTop(element.scrollTop > 180);
    };

    element.addEventListener("scroll", onScroll, { passive: true });
    return () => element.removeEventListener("scroll", onScroll);
  }, [bodyRef]);

  const handleScrollToTop = () => {
    bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Reset loaded source bundle when switching components
  useEffect(() => {
    setSource(null);
    setHtml(null);
    setGlslSource(null);
    setGlslHtml(null);
  }, [component?.slug]);

  // Dynamically load component source bundle when drawer opens
  useEffect(() => {
    if (!isOpen || !component?.slug || source) return;
    setLoading(true);
    import(`@/lib/registry/sources/${component.slug}`)
      .then((mod) => {
        setSource(mod.source || "// Source not available");
        setHtml(mod.html || null);
        setGlslSource(mod.glslSource || null);
        setGlslHtml(mod.glslHtml || null);
      })
      .catch(() => {
        setSource("// Source not available");
        setHtml(null);
        setGlslSource(null);
        setGlslHtml(null);
      })
      .finally(() => setLoading(false));
  }, [isOpen, component?.slug, source]);

  const registryUrl = `${SITE_URL}/r/${component.slug}.json`;
  const installCommands: Record<PackageManager, string> = useMemo(
    () => ({
      npm: `npx shadcn@latest add ${registryUrl}`,
      pnpm: `pnpm dlx shadcn@latest add ${registryUrl}`,
      yarn: `yarn dlx shadcn@latest add ${registryUrl}`,
      bun: `bunx --bun shadcn@latest add ${registryUrl}`,
    }),
    [registryUrl],
  );

  const usageSnippet = useMemo(
    () => buildUsageSnippet(component, controlValues),
    [component, controlValues],
  );

  if (!component) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCopyForAgent = () => {
    const prompt = buildAgentInstallPrompt({
      component,
      cliCommand: installCommands[pkgManager],
      usageSnippet,
    });
    handleCopy(prompt, "agent");
  };

  return (
    <aside
      className={`specimen-ledger ${isOpen ? "open" : ""}`}
      aria-label="Component Code and Integration"
      onWheel={(event) => event.stopPropagation()}
      onTouchMove={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className="ledger-close-btn"
        onClick={onClose}
        title="Close Panel (ESC)"
        aria-label="Close Code Panel"
      >
        <X size={15} />
      </button>

      <div ref={bodyRef} className="ledger-body">
        {/* Section 1: One-line CLI Install */}
        <div className="ledger-section">
          <div className="ledger-section-header-row">
            <span className="section-tag">INSTALL</span>
            <button
              type="button"
              className={`code-agent-copy-btn ${copiedId === "agent" ? "copied" : ""}`}
              onClick={handleCopyForAgent}
              title="Copy concise AI install prompt with CLI command and your current settings"
            >
              {copiedId === "agent" ? (
                <>
                  <Check size={13} strokeWidth={2.2} />
                  <span>Copied for AI</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} strokeWidth={1.9} />
                  <span>Copy for AI Agent</span>
                </>
              )}
            </button>
          </div>
          <div className="pkg-tabs">
            {(["npm", "pnpm", "yarn", "bun"] as PackageManager[]).map((manager) => (
              <button
                key={manager}
                type="button"
                className={`pkg-tab ${pkgManager === manager ? "active" : ""}`}
                onClick={() => setPkgManager(manager)}
              >
                {manager}
              </button>
            ))}
          </div>
          <div className="code-install-box">
            <div className="code-install-content">
              <pre className="code-pre">
                <code>{installCommands[pkgManager]}</code>
              </pre>
            </div>
            <button
              type="button"
              className={`code-copy-text-btn ${copiedId === "install" ? "copied" : ""}`}
              onClick={() => handleCopy(installCommands[pkgManager], "install")}
              title="Copy Command"
              aria-label="Copy Command"
            >
              {copiedId === "install" ? (
                <Check size={15} strokeWidth={2.2} className="copy-icon-check" />
              ) : (
                <Copy size={15} strokeWidth={2} className="copy-icon-copy" />
              )}
            </button>
          </div>
        </div>

        {/* Section 2: Live Usage Snippet */}
        <div className="ledger-section">
          <div className="ledger-section-header-row">
            <span className="section-tag">USAGE</span>
            <button
              type="button"
              className={`code-copy-text-btn ${copiedId === "usage" ? "copied" : ""}`}
              onClick={() => handleCopy(usageSnippet, "usage")}
              title="Copy Usage Snippet"
              aria-label="Copy Usage Snippet"
            >
              {copiedId === "usage" ? (
                <Check size={15} strokeWidth={2.2} className="copy-icon-check" />
              ) : (
                <Copy size={15} strokeWidth={2} className="copy-icon-copy" />
              )}
            </button>
          </div>
          <div className="code-install-box">
            <div className="code-install-content">
              <pre className="code-pre">
                <code>{usageSnippet}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* Section 3: Primary Source Code (single clean view, zero file tabs) */}
        <div className="ledger-section">
          <div className="ledger-section-header-row">
            <span className="section-tag">SOURCE CODE</span>
            <button
              type="button"
              className={`code-copy-text-btn ${copiedId === "source" ? "copied" : ""}`}
              onClick={() => source && handleCopy(source, "source")}
              title="Copy Source Code"
              aria-label="Copy Source Code"
            >
              {copiedId === "source" ? (
                <Check size={15} strokeWidth={2.2} className="copy-icon-check" />
              ) : (
                <Copy size={15} strokeWidth={2} className="copy-icon-copy" />
              )}
            </button>
          </div>
          <DraggableCodeArea className="code-container">
            {loading ? (
              <p className="ledger-desc">Loading source...</p>
            ) : html ? (
              <div className="code-shiki-block" dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
              <pre className="code-pre">
                <code>{source || ""}</code>
              </pre>
            )}
          </DraggableCodeArea>
        </div>

        {/* Section 4: Standalone GLSL if present */}
        {glslSource && (
          <div className="ledger-section">
            <div className="ledger-section-header-row">
              <span className="section-tag">SHADERS (GLSL)</span>
              <button
                type="button"
                className={`code-copy-text-btn ${copiedId === "glsl" ? "copied" : ""}`}
                onClick={() => handleCopy(glslSource, "glsl")}
                title="Copy GLSL Code"
                aria-label="Copy GLSL Code"
              >
                {copiedId === "glsl" ? (
                  <Check size={15} strokeWidth={2.2} className="copy-icon-check" />
                ) : (
                  <Copy size={15} strokeWidth={2} className="copy-icon-copy" />
                )}
              </button>
            </div>
            <DraggableCodeArea className="code-container">
              {glslHtml ? (
                <div className="code-shiki-block" dangerouslySetInnerHTML={{ __html: glslHtml }} />
              ) : (
                <pre className="code-pre">
                  <code>{glslSource}</code>
                </pre>
              )}
            </DraggableCodeArea>
          </div>
        )}
      </div>

      <button
        type="button"
        className={`ledger-scroll-top-btn ${showScrollTop ? "visible" : ""}`}
        onClick={handleScrollToTop}
        title="Scroll to top"
        aria-label="Scroll to top"
      >
        <span className="scroll-top-arrow-slot" aria-hidden="true">
          <span className="scroll-top-arrow-roller">
            <ArrowUp size={13} strokeWidth={2.2} />
            <ArrowUp size={13} strokeWidth={2.2} />
          </span>
        </span>
        <span>TOP</span>
      </button>
    </aside>
  );
}
