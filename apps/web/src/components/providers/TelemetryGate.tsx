"use client";

import React, { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import {
  COOKIE_PREFS_EVENT,
  COOKIE_PREFS_STORAGE_KEY,
  type CookiePreferences,
  DEFAULT_COOKIE_PREFERENCES,
  readCookiePreferences,
} from "@/lib/cookie-preferences";

export function TelemetryGate() {
  const [hasMounted, setHasMounted] = useState(false);
  const [prefs, setPrefs] = useState<CookiePreferences>(DEFAULT_COOKIE_PREFERENCES);

  useEffect(() => {
    setHasMounted(true);
    setPrefs(readCookiePreferences());

    const handlePreferenceChange = (event: Event) => {
      const customEvent = event as CustomEvent<CookiePreferences>;
      if (customEvent.detail) {
        setPrefs(customEvent.detail);
      } else {
        setPrefs(readCookiePreferences());
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === COOKIE_PREFS_STORAGE_KEY || event.key === null) {
        setPrefs(readCookiePreferences());
      }
    };

    window.addEventListener(COOKIE_PREFS_EVENT, handlePreferenceChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(COOKIE_PREFS_EVENT, handlePreferenceChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  if (!hasMounted) {
    return null;
  }

  return (
    <>
      {prefs.analytics ? <Analytics /> : null}
      {prefs.speedInsights ? <SpeedInsights /> : null}
    </>
  );
}

