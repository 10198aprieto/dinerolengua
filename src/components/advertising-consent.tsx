import { useEffect } from "react";
import { canTrack, onConsentChange } from "@/lib/consent";
export function AdvertisingConsent() {
  useEffect(() => {
    let active = true;
    const update = async () => {
      const allowed = await canTrack("advertising");
      if (!active) return;
      const existing = document.getElementById("adsense-consented");
      if (!allowed) { existing?.remove(); return; }
      if (existing) return;
      const script = document.createElement("script");
      script.id = "adsense-consented"; script.defer = true; script.crossOrigin = "anonymous";
      script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7982425877279613";
      document.head.append(script);
    };
    void update(); const off = onConsentChange(() => { void update(); });
    return () => { active = false; off(); };
  }, []);
  return null;
}
