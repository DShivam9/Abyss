"use client";

import React from "react";
import { openCookieSettings } from "@/lib/cookie-preferences";

export function CookieSettingsPanel() {
  return (
    <div className="legal-settings-trigger-wrap">
      <button
        type="button"
        className="legal-settings-trigger"
        onClick={openCookieSettings}
      >
        Cookie Settings
      </button>
    </div>
  );
}
