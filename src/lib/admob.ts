import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  RewardAdPluginEvents,
  type AdMobBannerSize,
  type AdMobRewardItem,
} from "@capacitor-community/admob";

/**
 * Thai-PaO Google AdMob configuration.
 * Uses live IDs for production Android builds and supports optional overrides
 * via environment variables.
 */
export const ADMOB_CONFIG = {
  appId: (
    import.meta.env.VITE_ADMOB_APP_ID ||
    "ca-app-pub-1696889196958891~3311884880"
  ).trim(),
  bannerAdUnitId: (
    import.meta.env.VITE_ADMOB_BANNER_ID ||
    "ca-app-pub-1696889196958891/8863727910"
  ).trim(),
  rewardedAdUnitId: (
    import.meta.env.VITE_ADMOB_REWARDED_ID ||
    "ca-app-pub-1696889196958891/1527341566"
  ).trim(),
} as const;

// Google official Android test Ad Unit IDs (used as safe fallbacks when live credentials fail format checks)
const GOOGLE_ANDROID_TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
const GOOGLE_ANDROID_TEST_REWARDED_ID = "ca-app-pub-3940256099942544/5224354917";

const LIVE_APP_ID_REGEX = /^ca-app-pub-\d{16}~\d{10}$/;
const LIVE_AD_UNIT_ID_REGEX = /^ca-app-pub-\d{16}\/\d{10}$/;
const DEFAULT_ADAPTIVE_BANNER_HEIGHT_PX = 60;
const RETRY_DELAY_MS = 45_000;

export const HAS_LIVE_APP_ID = LIVE_APP_ID_REGEX.test(ADMOB_CONFIG.appId);
export const HAS_LIVE_BANNER_ID = LIVE_AD_UNIT_ID_REGEX.test(ADMOB_CONFIG.bannerAdUnitId);
export const HAS_LIVE_REWARDED_ID = LIVE_AD_UNIT_ID_REGEX.test(ADMOB_CONFIG.rewardedAdUnitId);

export const RESOLVED_BANNER_AD_UNIT_ID = HAS_LIVE_BANNER_ID
  ? ADMOB_CONFIG.bannerAdUnitId
  : GOOGLE_ANDROID_TEST_BANNER_ID;

export const RESOLVED_REWARDED_AD_UNIT_ID = HAS_LIVE_REWARDED_ID
  ? ADMOB_CONFIG.rewardedAdUnitId
  : GOOGLE_ANDROID_TEST_REWARDED_ID;

export const IS_ADMOB_TEST_MODE = !HAS_LIVE_APP_ID;

export type AdMobBannerStatus = "idle" | "loading" | "loaded" | "failed";

export interface RewardedAdResult {
  rewarded: boolean;
  item?: AdMobRewardItem;
  earlyDismissed?: boolean;
  error?: string;
}

let sdkInitialized = false;
let initPromise: Promise<void> | null = null;

let rewardedAdLoaded = false;
let isPreparingRewarded = false;
let prepareRewardedPromise: Promise<boolean> | null = null;

/**
 * Initializes the Google AdMob SDK once. Safe to call multiple times.
 */
export async function ensureAdMobInitialized(): Promise<void> {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) {
    return;
  }
  if (sdkInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await AdMob.initialize({
        initializeForTesting: IS_ADMOB_TEST_MODE,
      });
      sdkInitialized = true;
    } catch (err) {
      console.warn("[AdMob] SDK initialization warning:", err);
      // Let it continue so individual ad calls can attempt or fail gracefully
      sdkInitialized = true;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

function setBannerHeightCssVar(heightPx: number) {
  if (typeof document === "undefined") return;
  const clamped = Math.max(0, Math.round(heightPx));
  document.documentElement.style.setProperty(
    "--admob-banner-height",
    `${clamped}px`
  );
}

/**
 * Initializes the Google AdMob SDK and mounts an anchored bottom adaptive banner
 * on native Android/iOS builds. Safely no-ops on web browsers and swallows SDK
 * load errors so core translation features are never impacted.
 */
export function startAdMobBanner(
  onStatusChange?: (status: AdMobBannerStatus, heightPx: number) => void
): () => void {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) {
    setBannerHeightCssVar(0);
    onStatusChange?.("idle", 0);
    return () => {};
  }

  let disposed = false;
  let retryTimer: number | undefined;
  let currentHeight = DEFAULT_ADAPTIVE_BANNER_HEIGHT_PX;
  const listeners: PluginListenerHandle[] = [];

  const updateState = (status: AdMobBannerStatus, heightPx: number) => {
    if (disposed) return;
    currentHeight = Math.max(0, Math.round(heightPx));
    setBannerHeightCssVar(currentHeight);
    onStatusChange?.(status, currentHeight);
  };

  const clearRetryTimer = () => {
    if (retryTimer !== undefined) {
      window.clearTimeout(retryTimer);
      retryTimer = undefined;
    }
  };

  const showBannerSafely = async () => {
    if (disposed) return;
    try {
      await AdMob.showBanner({
        adId: RESOLVED_BANNER_AD_UNIT_ID,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: IS_ADMOB_TEST_MODE,
      });
    } catch {
      updateState("failed", 0);
      scheduleRetry();
    }
  };

  const scheduleRetry = () => {
    clearRetryTimer();
    if (disposed) return;
    retryTimer = window.setTimeout(() => {
      if (disposed) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return;
      }
      showBannerSafely().catch(() => {});
    }, RETRY_DELAY_MS);
  };

  const handleOnline = () => {
    if (disposed || currentHeight > 0) return;
    showBannerSafely().catch(() => {});
  };

  const initAndMount = async () => {
    updateState("loading", DEFAULT_ADAPTIVE_BANNER_HEIGHT_PX);

    try {
      await ensureAdMobInitialized();

      if (disposed) return;

      const sizeHandle = await AdMob.addListener(
        BannerAdPluginEvents.SizeChanged,
        (size: AdMobBannerSize) => {
          const nextHeight =
            typeof size?.height === "number" && size.height > 0
              ? size.height
              : 0;
          if (nextHeight > 0) {
            updateState("loaded", nextHeight);
          } else {
            updateState("failed", 0);
          }
        }
      );
      listeners.push(sizeHandle);

      const loadedHandle = await AdMob.addListener(
        BannerAdPluginEvents.Loaded,
        () => {
          clearRetryTimer();
          updateState(
            "loaded",
            currentHeight > 0 ? currentHeight : DEFAULT_ADAPTIVE_BANNER_HEIGHT_PX
          );
        }
      );
      listeners.push(loadedHandle);

      const failedHandle = await AdMob.addListener(
        BannerAdPluginEvents.FailedToLoad,
        () => {
          updateState("failed", 0);
          scheduleRetry();
        }
      );
      listeners.push(failedHandle);

      if (disposed) {
        await Promise.all(listeners.map((h) => h.remove().catch(() => {})));
        return;
      }

      window.addEventListener("online", handleOnline);
      await showBannerSafely();

      // In the background, also pre-prepare the first rewarded ad so user doesn't wait
      prepareRewardedAd().catch(() => {});
    } catch {
      updateState("failed", 0);
    }
  };

  initAndMount().catch(() => {
    updateState("failed", 0);
  });

  return () => {
    disposed = true;
    clearRetryTimer();
    window.removeEventListener("online", handleOnline);
    setBannerHeightCssVar(0);
    for (const handle of listeners) {
      handle.remove().catch(() => {});
    }
    AdMob.removeBanner().catch(() => {});
  };
}

/**
 * Checks whether a rewarded video ad is currently prepared and ready to show.
 */
export function isRewardedAdReady(): boolean {
  return rewardedAdLoaded;
}

/**
 * Pre-loads a rewarded video ad in the background.
 */
export async function prepareRewardedAd(): Promise<boolean> {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) {
    return false;
  }
  if (rewardedAdLoaded) {
    return true;
  }
  if (prepareRewardedPromise) {
    return prepareRewardedPromise;
  }

  prepareRewardedPromise = (async () => {
    try {
      await ensureAdMobInitialized();
      isPreparingRewarded = true;
      await AdMob.prepareRewardVideoAd({
        adId: RESOLVED_REWARDED_AD_UNIT_ID,
        isTesting: IS_ADMOB_TEST_MODE,
      });
      rewardedAdLoaded = true;
      return true;
    } catch (err) {
      rewardedAdLoaded = false;
      console.warn("[AdMob] Rewarded video prepare warning:", err);
      return false;
    } finally {
      isPreparingRewarded = false;
      prepareRewardedPromise = null;
    }
  })();

  return prepareRewardedPromise;
}

/**
 * Shows the native AdMob rewarded video ad.
 * Returns a promise resolving to:
 * - { rewarded: true, item }: User watched video to completion and earned the reward
 * - { rewarded: false, earlyDismissed: true }: User closed/dismissed the ad early before earning reward
 * - { rewarded: false, error: string }: Failed to show or load the ad
 */
export async function showNativeRewardedAd(): Promise<RewardedAdResult> {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) {
    return {
      rewarded: false,
      error: "Rewarded ads are supported on Android native app.",
    };
  }

  // If not prepared yet, attempt to prepare it
  if (!rewardedAdLoaded) {
    const ready = await prepareRewardedAd();
    if (!ready) {
      return {
        rewarded: false,
        error: "Rewarded ad could not be loaded. Please check your internet connection.",
      };
    }
  }

  return new Promise<RewardedAdResult>(async (resolve) => {
    let resolved = false;
    let earnedReward: AdMobRewardItem | undefined;
    let isRewarded = false;
    const listeners: PluginListenerHandle[] = [];

    const cleanup = async () => {
      rewardedAdLoaded = false;
      for (const h of listeners) {
        h.remove().catch(() => {});
      }
      // Silently pre-load the next rewarded ad in the background for subsequent translations
      setTimeout(() => {
        prepareRewardedAd().catch(() => {});
      }, 1000);
    };

    const finish = async (result: RewardedAdResult) => {
      if (resolved) return;
      resolved = true;
      await cleanup();
      resolve(result);
    };

    try {
      // 1. Listen for reward earned
      const rewardedHandle = await AdMob.addListener(
        RewardAdPluginEvents.Rewarded,
        (rewardItem: AdMobRewardItem) => {
          isRewarded = true;
          earnedReward = rewardItem;
        }
      );
      listeners.push(rewardedHandle);

      // 2. Listen for dismiss
      const dismissedHandle = await AdMob.addListener(
        RewardAdPluginEvents.Dismissed,
        () => {
          if (isRewarded) {
            finish({ rewarded: true, item: earnedReward });
          } else {
            finish({ rewarded: false, earlyDismissed: true });
          }
        }
      );
      listeners.push(dismissedHandle);

      // 3. Listen for failed to show
      const failedToShowHandle = await AdMob.addListener(
        RewardAdPluginEvents.FailedToShow,
        (error) => {
          finish({
            rewarded: false,
            earlyDismissed: false,
            error: error?.message || "Failed to show rewarded ad.",
          });
        }
      );
      listeners.push(failedToShowHandle);

      // 4. Now launch the rewarded video ad
      await AdMob.showRewardVideoAd().catch((err) => {
        finish({
          rewarded: false,
          earlyDismissed: false,
          error: err instanceof Error ? err.message : "Ad playback failed.",
        });
      });
    } catch (err) {
      finish({
        rewarded: false,
        earlyDismissed: false,
        error: err instanceof Error ? err.message : "Could not display rewarded ad.",
      });
    }
  });
}
