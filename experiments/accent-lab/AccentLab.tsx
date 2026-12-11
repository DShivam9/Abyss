"use client";

import React, { useState } from "react";

import "./accent-lab.css";

interface SwatchCandidate {
  name: string;
  hex: string;
  ink: "#080808" | "#FFFFFF";
  note: string;
}

const ACCENT_CANDIDATES: readonly SwatchCandidate[] = [
  { name: "Hang-Tag Orange", hex: "#FF5E1A", ink: "#080808", note: "Baseline (locked)" },
  { name: "Crisp Sky", hex: "#38BDF8", ink: "#080808", note: "Pure daylight sky blue" },
  { name: "Electric Sky", hex: "#29B6FF", ink: "#080808", note: "High-chroma signal sky" },
  { name: "Glacial Sky", hex: "#67D4FF", ink: "#080808", note: "Luminous arctic ice sky" },
  { name: "Zenith Sky", hex: "#1DA1FF", ink: "#080808", note: "Deep high-altitude sky" },
  { name: "Periwinkle Sky", hex: "#6BA6FF", ink: "#080808", note: "Atmospheric cornflower sky" },
  { name: "Electric Peach", hex: "#FF9154", ink: "#080808", note: "Warm studio terracotta-peach" },
  { name: "Solar Pistachio", hex: "#9EF01A", ink: "#080808", note: "Crisp botanical green" },
  { name: "Orchid Pulse", hex: "#E056FD", ink: "#080808", note: "Electric studio orchid" },
  { name: "Amber Saffron", hex: "#FFAA1D", ink: "#080808", note: "Rich warm saffron gold" },
];

export function AccentLabView() {
  const [labTheme, setLabTheme] = useState<"dark" | "light">("dark");
  const [customHex, setCustomHex] = useState("#FF5E1A");
  const [customInk, setCustomInk] = useState<"#080808" | "#FFFFFF">("#080808");
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleCopy = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1200);
  };

  const swatches: readonly SwatchCandidate[] = [
    ...ACCENT_CANDIDATES,
    { name: "Custom Test", hex: customHex, ink: customInk, note: "Live picker swatch" },
  ];

  return (
    <div className="accent-lab-page" data-lab-theme={labTheme}>
      <div className="accent-lab-shell">
        <header className="accent-lab-header">
          <div>
            <h1 className="accent-lab-title">Accent Lab</h1>
            <p className="accent-lab-sub">
              Hang-Tag Orange baseline + fresh CTA pigments on Abyss dark (#080808) and light (#f4f4f3).
            </p>
          </div>

          <div className="accent-lab-controls">
            <label className="accent-lab-custom">
              <input
                type="color"
                className="accent-lab-color-picker"
                value={/^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : "#FF5E1A"}
                onChange={(e) => setCustomHex(e.target.value.toUpperCase())}
                aria-label="Pick custom accent color"
              />
              <input
                type="text"
                className="accent-lab-hex-input"
                value={customHex}
                onChange={(e) => setCustomHex(e.target.value.toUpperCase())}
                aria-label="Custom hex value"
              />
            </label>

            <button
              type="button"
              className="accent-lab-toggle"
              onClick={() => setCustomInk((prev) => (prev === "#080808" ? "#FFFFFF" : "#080808"))}
            >
              Custom ink: {customInk === "#080808" ? "Dark" : "White"}
            </button>

            <button
              type="button"
              className="accent-lab-toggle"
              onClick={() => setLabTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            >
              Surface: {labTheme === "dark" ? "Dark" : "Light"}
            </button>
          </div>
        </header>

        <main className="accent-lab-grid">
          {swatches.map((swatch) => (
            <article
              key={swatch.name}
              className="accent-lab-card"
              style={
                {
                  "--swatch": swatch.hex,
                  "--swatch-ink": swatch.ink,
                } as React.CSSProperties
              }
            >
              <div className="accent-lab-stage">
                <span className="accent-lab-stub">NEW</span>
                <button
                  type="button"
                  className="accent-lab-cta"
                  onClick={() => handleCopy(swatch.hex)}
                >
                  Explore motion ↗
                </button>
                <span className="accent-lab-swatch-bar" aria-hidden="true" />
              </div>

              <div className="accent-lab-meta">
                <div>
                  <h2 className="accent-lab-name">{swatch.name}</h2>
                  <p className="accent-lab-note">{swatch.note}</p>
                </div>

                <button
                  type="button"
                  className="accent-lab-copy"
                  onClick={() => handleCopy(swatch.hex)}
                >
                  <span className="accent-lab-dot" aria-hidden="true" />
                  <span>{copiedHex === swatch.hex ? "Copied" : swatch.hex}</span>
                </button>
              </div>
            </article>
          ))}
        </main>
      </div>
    </div>
  );
}
