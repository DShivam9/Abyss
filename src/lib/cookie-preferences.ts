import { COOKIE_STORAGE_KEY, LEGACY_COOKIE_STORAGE_KEY } from "./constants";

export const COOKIE_PREFS_STORAGE_KEY = COOKIE_STORAGE_KEY;
export const COOKIE_PREFS_EVENT = "ui:cookie-preferences-changed";
export const OPEN_COOKIE_SETTINGS_EVENT = "ui:open-cookie-settings";

export function openCookieSettings(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
  }
}

export interface CookiePreferences {
  analytics: boolean;
  speedInsights: boolean;
}

export const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  analytics: true,
  speedInsights: true,
};

export function readCookiePreferences(): CookiePreferences {
  if (typeof window === "undefined") {
    return DEFAULT_COOKIE_PREFERENCES;
  }

  try {
    const raw =
      localStorage.getItem(COOKIE_PREFS_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_COOKIE_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_COOKIE_PREFERENCES;
    }

    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    return {
      analytics:
        typeof parsed.analytics === "boolean"
          ? parsed.analytics
          : DEFAULT_COOKIE_PREFERENCES.analytics,
      speedInsights:
        typeof parsed.speedInsights === "boolean"
          ? parsed.speedInsights
          : DEFAULT_COOKIE_PREFERENCES.speedInsights,
    };
  } catch (err) {
    console.warn("[cookie-preferences] failed to read saved preferences", err);
    return DEFAULT_COOKIE_PREFERENCES;
  }
}

export function writeCookiePreferences(prefs: CookiePreferences): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(COOKIE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn("[cookie-preferences] failed to persist preferences", err);
  }

  window.dispatchEvent(new CustomEvent<CookiePreferences>(COOKIE_PREFS_EVENT, { detail: prefs }));
}
