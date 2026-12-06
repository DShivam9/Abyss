"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import { OPEN_COOKIE_SETTINGS_EVENT } from "@/lib/cookie-preferences";

const LazyCookieSettingsModal = dynamic(
  () => import("./CookieSettingsModal").then((mod) => mod.CookieSettingsModal),
  { ssr: false },
);

export function CookieSettingsLoader() {
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return;
    const onOpen = () => setActivated(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen, { once: true });
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
  }, [activated]);

  return activated ? <LazyCookieSettingsModal initialOpen /> : null;
}
