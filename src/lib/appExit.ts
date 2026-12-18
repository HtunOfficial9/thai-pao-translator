import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";

/**
 * Cleanly exits the Android native application.
 * On web/browser, attempts to close window or returns smoothly.
 */
export async function exitApp(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await CapApp.exitApp();
    } catch (err) {
      console.warn("Could not exit native app:", err);
    }
  } else {
    if (typeof window !== "undefined") {
      try {
        window.close();
      } catch {
        // Window close blocked by browser
      }
    }
  }
}
