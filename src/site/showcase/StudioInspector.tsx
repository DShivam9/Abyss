"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Sparkles, X } from "lucide-react";

import { buildAgentInstallPrompt } from "@/lib/agent-prompt";
import { SITE_URL } from "@/lib/constants";
import type { ComponentDetail, ControlConfig } from "@/lib/registry/types";

import { SpecimenInfoSheet } from "./SpecimenInfoSheet";
import type { StudioPanelMode } from "./SpecimenRail";

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

interface StudioInspectorProps {
  component: ComponentDetail;
  controls: readonly ControlConfig[];
  controlValues: Record<string, string | number | boolean>;
  activePanel: Exclude<StudioPanelMode, null>;
  isOpen: boolean;
  onClose: () => void;
}

const PACKAGE_MANAGERS: readonly PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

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
  controls,
  controlValues,
  activePanel,
  isOpen,
  onClose,
}: StudioInspectorProps) {
  const [pkgManager, setPkgManager] = useState<PackageManager>("npm");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [glslSource, setGlslSource] = useState<string | null>(null);
  const [glslHtml, setGlslHtml] = useState<string | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);

  const scrollBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0 });
  }, [activePanel, component.slug]);

  useEffect(() => {
    setSource(null);
    setHtml(null);
    setGlslSource(null);
    setGlslHtml(null);
  }, [component.slug]);

  useEffect(() => {
    if (!isOpen || activePanel !== "code" || !component.slug || source) return;
    let cancelled = false;
    setLoadingSource(true);
    import(`@/lib/registry/sources/${component.slug}`)
      .then((mod) => {
        if (cancelled) return;
        setSource(mod.source || "// Source not available");
        setHtml(mod.html || null);
        setGlslSource(mod.glslSource || null);
        setGlslHtml(mod.glslHtml || null);
      })
      .catch(() => {
        if (cancelled) return;
        setSource("// Source not available");
        setHtml(null);
        setGlslSource(null);
        setGlslHtml(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activePanel, component.slug, source]);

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

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1400);
  };

  const handleCopyForAgent = () => {
    const prompt = buildAgentInstallPrompt({
      component,
      cliCommand: installCommands[pkgManager],
      usageSnippet,
    });
    copyText(prompt, "agent");
  };

  return (
    <aside
      className={`studio-inspector ${isOpen ? "is-open" : ""}`}
      aria-label="Component Inspector"
      aria-hidden={!isOpen}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div className="studio-inspector-surface">
        {activePanel === "code" && (
          <header className="studio-inspector-header">
            <div className="studio-inspector-heading">
              <span className="studio-inspector-category">Code</span>
              <h1 className="studio-inspector-title">{component.label}</h1>
            </div>

            <div className="studio-inspector-actions">
              <button
                type="button"
                className={`studio-ai-btn ${copiedId === "agent" ? "is-copied" : ""}`}
                onClick={handleCopyForAgent}
                title="Copy concise AI install prompt with current settings"
              >
                {copiedId === "agent" ? (
                  <Check size={13} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Sparkles size={13} strokeWidth={1.85} aria-hidden="true" />
                )}
                <span>{copiedId === "agent" ? "Copied" : "Copy for AI"}</span>
              </button>

              <button
                type="button"
                className="studio-icon-btn"
                onClick={onClose}
                aria-label="Close panel"
                title="Close (ESC)"
              >
                <X size={15} strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>
          </header>
        )}

        <div
          ref={scrollBodyRef}
          className={`studio-inspector-body ${activePanel === "info" ? "is-info" : ""}`}
        >
          {activePanel === "info" ? (
            <SpecimenInfoSheet component={component} controls={controls} />
          ) : (
            <>
              <section className="studio-section">
                <div className="studio-section-head">
                  <span className="studio-section-label">Install</span>
                  <div className="studio-pm-tabs" role="tablist" aria-label="Package manager">
                    {PACKAGE_MANAGERS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        role="tab"
                        aria-selected={pkgManager === pm}
                        className={`studio-pm-tab ${pkgManager === pm ? "is-active" : ""}`}
                        onClick={() => setPkgManager(pm)}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="studio-code-row">
                  <code className="studio-code-inline">{installCommands[pkgManager]}</code>
                  <button
                    type="button"
                    className="studio-copy-btn"
                    onClick={() => copyText(installCommands[pkgManager], "install")}
                    aria-label="Copy install command"
                  >
                    {copiedId === "install" ? (
                      <Check size={13} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Copy size={13} strokeWidth={1.85} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </section>

              <section className="studio-section">
                <div className="studio-section-head">
                  <span className="studio-section-label">Usage</span>
                  <button
                    type="button"
                    className="studio-copy-btn"
                    onClick={() => copyText(usageSnippet, "usage")}
                    aria-label="Copy usage snippet"
                  >
                    {copiedId === "usage" ? (
                      <Check size={13} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Copy size={13} strokeWidth={1.85} aria-hidden="true" />
                    )}
                  </button>
                </div>
                <pre className="studio-code-block">
                  <code>{usageSnippet}</code>
                </pre>
              </section>

              <section className="studio-section">
                <div className="studio-section-head">
                  <span className="studio-section-label">Source</span>
                  {source && (
                    <button
                      type="button"
                      className="studio-copy-btn"
                      onClick={() => copyText(source, "source")}
                      aria-label="Copy source code"
                    >
                      {copiedId === "source" ? (
                        <Check size={13} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Copy size={13} strokeWidth={1.85} aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                {loadingSource ? (
                  <div className="studio-code-loading">Loading source…</div>
                ) : html ? (
                  <div
                    className="studio-code-block studio-shiki-wrap"
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                ) : (
                  <pre className="studio-code-block">
                    <code>{source || "// Source unavailable"}</code>
                  </pre>
                )}
              </section>

              {glslSource && (
                <section className="studio-section">
                  <div className="studio-section-head">
                    <span className="studio-section-label">Shader (GLSL)</span>
                    <button
                      type="button"
                      className="studio-copy-btn"
                      onClick={() => copyText(glslSource, "glsl")}
                      aria-label="Copy GLSL shader"
                    >
                      {copiedId === "glsl" ? (
                        <Check size={13} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Copy size={13} strokeWidth={1.85} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {glslHtml ? (
                    <div
                      className="studio-code-block studio-shiki-wrap"
                      dangerouslySetInnerHTML={{ __html: glslHtml }}
                    />
                  ) : (
                    <pre className="studio-code-block">
                      <code>{glslSource}</code>
                    </pre>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
