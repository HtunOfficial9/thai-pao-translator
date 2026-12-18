import { useEffect, useState } from "react";
import { type AdMobBannerStatus, startAdMobBanner } from "../lib/admob";

export function useAdMobBanner() {
  const [status, setStatus] = useState<AdMobBannerStatus>("idle");
  const [heightPx, setHeightPx] = useState(0);

  useEffect(() => {
    // Banner ad removed per user request
    return () => {};
  }, []);

  return {
    bannerStatus: status,
    bannerHeightPx: heightPx,
    isBannerReserved: heightPx > 0,
  };
}
