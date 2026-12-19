import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getApps, initializeApp } from "firebase/app";
import { getAnalytics, isSupported, setAnalyticsCollectionEnabled } from "firebase/analytics";
import { canTrack, onConsentChange } from "@/lib/consent";
import { getFirebaseConfig } from "@/lib/firebase.functions";

export function FirebaseAnalytics() {
  const loadConfig = useServerFn(getFirebaseConfig);

  useEffect(() => {
    let active = true;
    const update = async () => {
      if (window.location.pathname === "/alumno") return;
      const allowed = await canTrack("analytics");
      if (!active) return;
      const app = getApps()[0];
      if (!allowed) { if (app && await isSupported()) setAnalyticsCollectionEnabled(getAnalytics(app), false); return; }
      const config = await loadConfig();
      if (!active || !config.apiKey || !config.measurementId || !(await isSupported()) || !(await canTrack("analytics"))) return;
      const initialized = app ?? initializeApp(config);
      setAnalyticsCollectionEnabled(getAnalytics(initialized), true);
    };
    void update().catch(() => {});
    const off = onConsentChange(() => { void update().catch(() => {}); });
    return () => { active = false; off(); };
  }, [loadConfig]);

  return null;
}