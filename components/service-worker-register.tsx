"use client";

import { useEffect } from "react";

// Imported for its side effect: starts listening for `beforeinstallprompt`
// on every page, so the Install app menu item can use it later.
import "@/lib/pwa-install";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // Only in production builds: a dev service worker interferes with hot reload.
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);

  return null;
}
