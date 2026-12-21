import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signOut as firebaseSignOut,
  User,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { withRetryBackoff } from "./retry";
import { APP_PUBLIC_URL } from "./share";

export const ADMIN_EMAIL = "htunofficial9@gmail.com";

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  emailVerified?: boolean;
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("openid");
googleProvider.addScope("profile");
googleProvider.addScope("email");
googleProvider.setCustomParameters({ prompt: "select_account" });

export function isVerifiedAdminUser(authUser: User | null = auth.currentUser): boolean {
  if (!authUser || !authUser.email || !authUser.emailVerified) {
    return false;
  }
  return authUser.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function isOwnerAdmin(user: AppUser | User | null): boolean {
  const currentAuthUser = auth.currentUser;
  if (!isVerifiedAdminUser(currentAuthUser)) return false;
  if (!user?.email || !user?.uid) return false;
  return (
    user.uid === currentAuthUser!.uid &&
    user.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

export function makeGmailUid(email: string): string {
  const clean = email.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 80);
  return `u_${clean}`;
}

// Startup connection verification
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn("Firebase client is currently offline or connecting.");
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type PlatformCategory = "apk" | "web" | "unknown";
export type PlatformValue = "apk" | "web";

export interface PlatformMetadataInput {
  platform?: unknown;
  lastPlatform?: unknown;
  source?: unknown;
  device?: unknown;
  userAgent?: unknown;
  loginMethod?: unknown;
  loginSource?: unknown;
  client?: unknown;
  appPlatform?: unknown;
  os?: unknown;
}

export function normalizePlatformCategory(
  input?: string | PlatformMetadataInput | null
): PlatformCategory {
  if (!input) return "unknown";

  const classifyToken = (raw: unknown): PlatformCategory | null => {
    if (typeof raw !== "string") return null;
    const v = raw.trim().toLowerCase();
    if (!v) return null;
    if (
      v === "apk" ||
      v === "android" ||
      v === "capacitor" ||
      v === "capacitor-android" ||
      v === "twa" ||
      v === "native" ||
      v === "android-apk" ||
      v === "android_apk"
    ) {
      return "apk";
    }
    if (
      v === "web" ||
      v === "browser" ||
      v === "pwa" ||
      v === "desktop" ||
      v === "mobile-web" ||
      v === "mobile_web"
    ) {
      return "web";
    }
    return null;
  };

  if (typeof input === "string") {
    return classifyToken(input) ?? "unknown";
  }

  // Prefer explicit platform/source fields first
  for (const candidate of [
    input.lastPlatform,
    input.platform,
    input.source,
    input.appPlatform,
    input.client,
    input.loginSource,
  ]) {
    const matched = classifyToken(candidate);
    if (matched) return matched;
  }

  // Fallback: infer from device / user-agent / login metadata if present
  const metaText = [
    input.device,
    input.userAgent,
    input.loginMethod,
    input.source,
    input.os,
  ]
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    .join(" ")
    .toLowerCase();

  if (metaText) {
    if (
      metaText.includes("capacitor") ||
      metaText.includes("com.pao.thaipao.translator") ||
      metaText.includes("android apk") ||
      metaText.includes("; wv)") ||
      metaText.includes("twa")
    ) {
      return "apk";
    }
    if (
      metaText.includes("mozilla/") ||
      metaText.includes("chrome/") ||
      metaText.includes("safari/") ||
      metaText.includes("firefox/") ||
      metaText.includes("edg/") ||
      metaText.includes("browser") ||
      metaText.includes("pwa")
    ) {
      return "web";
    }
  }

  return "unknown";
}

export function detectClientPlatform(): {
  platform: PlatformValue;
  lastPlatform: PlatformValue;
  source: "capacitor-android" | "pwa" | "browser";
} {
  if (Capacitor.isNativePlatform()) {
    return {
      platform: "apk",
      lastPlatform: "apk",
      source: "capacitor-android",
    };
  }
  let isStandalonePwa = false;
  try {
    isStandalonePwa =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(display-mode: standalone)").matches === true ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone ===
          true);
  } catch {
    isStandalonePwa = false;
  }
  return {
    platform: "web",
    lastPlatform: "web",
    source: isStandalonePwa ? "pwa" : "browser",
  };
}

export async function syncUserProfileDoc(
  uid: string,
  email: string,
  displayName: string,
  photoURL = ""
): Promise<void> {
  const userRef = doc(db, "users", uid);
  const { platform, lastPlatform, source } = detectClientPlatform();
  const payload = {
    uid: uid.slice(0, 128),
    displayName: (displayName || "Thai-PaO User").slice(0, 100),
    email: (email || "").slice(0, 150),
    photoURL: (photoURL || "").slice(0, 500),
    lastLoginAt: new Date().toISOString().slice(0, 40),
    platform,
    lastPlatform,
    source,
  };
  try {
    await withRetryBackoff(
      () =>
        Promise.race([
          setDoc(userRef, payload, { merge: true }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Profile sync timeout")), 4500)
          ),
        ]),
      { maxRetries: 2, delaysMs: [1000, 2500] }
    );
  } catch (err) {
    console.warn("Failed to sync profile doc:", err);
  }
}

export async function syncUserProfile(user: User): Promise<void> {
  await syncUserProfileDoc(
    user.uid,
    user.email || "",
    user.displayName || "Thai-PaO User",
    user.photoURL || ""
  );
}

export async function loginWithGmailDirect(
  email: string,
  displayName: string
): Promise<AppUser> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !trimmedEmail.includes("@")) {
    throw new Error("ကျေးဇူးပြု၍ မှန်ကန်သော Gmail လိပ်စာကို ထည့်သွင်းပေးပါ။");
  }
  if (trimmedEmail === ADMIN_EMAIL.toLowerCase()) {
    throw new Error(
      "Admin အကောင့်အတွက် လုံခြုံရေးအရ 'Sign in with Google' ဖြင့်သာ အတည်ပြု ဝင်ရောက်ပေးပါ။"
    );
  }
  const trimmedName = displayName.trim() || trimmedEmail.split("@")[0] || "User";
  const uid = makeGmailUid(trimmedEmail);

  const appUser: AppUser = {
    uid,
    email: trimmedEmail,
    displayName: trimmedName,
    photoURL: "",
    emailVerified: false,
  };

  // 1. Instantly persist session in localStorage so login is immediate!
  try {
    localStorage.setItem("thaipao_user_session", JSON.stringify(appUser));
  } catch {
    // Ignore storage quota
  }

  // 2. Sync profile to Firestore asynchronously in background without delaying login
  syncUserProfileDoc(uid, trimmedEmail, trimmedName).catch((err) => {
    console.warn("Background profile sync notice:", err);
  });

  return appUser;
}

export function loadSavedUserSession(): AppUser | null {
  try {
    const raw = localStorage.getItem("thaipao_user_session");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.email && parsed.uid) {
      // Never trust emailVerified from localStorage; real verification comes from Firebase Auth
      return {
        ...parsed,
        emailVerified: false,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSavedUserSession(): void {
  try {
    localStorage.removeItem("thaipao_user_session");
  } catch {
    // Ignore
  }
}

export async function signInWithGoogle(): Promise<AppUser | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({
        url: `${APP_PUBLIC_URL}/?apk_auth=1`,
        presentationStyle: "popover",
      });
    } catch {
      // In case browser fails to open
    }
    return null;
  }

  try {
    const res = await signInWithPopup(auth, googleProvider);
    if (res.user) {
      await syncUserProfile(res.user).catch((err) =>
        console.warn("Could not sync user profile:", err)
      );
      const appUser: AppUser = {
        uid: res.user.uid,
        email: res.user.email || "",
        displayName: res.user.displayName || "Thai-PaO User",
        photoURL: res.user.photoURL || "",
        emailVerified: res.user.emailVerified,
      };
      try {
        localStorage.setItem("thaipao_user_session", JSON.stringify(appUser));
      } catch {}
      return appUser;
    }
    return null;
  } catch (err) {
    console.error("Google sign-in error:", err);
    throw err;
  }
}

export interface ApkAuthTokens {
  idToken: string;
  accessToken: string;
  email?: string;
  displayName?: string;
}

export async function signInWithGooglePopupForApkBridge(): Promise<ApkAuthTokens> {
  const res = await signInWithPopup(auth, googleProvider);
  const cred = GoogleAuthProvider.credentialFromResult(res);
  const idToken = cred?.idToken || (await res.user.getIdToken());
  const accessToken = cred?.accessToken || "";
  if (!idToken && !accessToken) {
    throw new Error("Could not obtain Google authentication tokens.");
  }
  if (res.user) {
    await syncUserProfile(res.user).catch(() => {});
  }
  return {
    idToken,
    accessToken,
    email: res.user?.email || "",
    displayName: res.user?.displayName || "",
  };
}

export async function signInWithGoogleTokens(
  idToken?: string | null,
  accessToken?: string | null
): Promise<AppUser> {
  if (!idToken && !accessToken) {
    throw new Error("Missing Google authentication token.");
  }
  const credential = GoogleAuthProvider.credential(
    idToken || null,
    accessToken || null
  );
  const res = await signInWithCredential(auth, credential);
  const appUser: AppUser = {
    uid: res.user.uid,
    email: res.user.email || "",
    displayName: res.user.displayName || "Thai-PaO User",
    photoURL: res.user.photoURL || "",
    emailVerified: res.user.emailVerified,
  };
  try {
    localStorage.setItem("thaipao_user_session", JSON.stringify(appUser));
  } catch {}
  syncUserProfile(res.user).catch((err) =>
    console.warn("Could not sync user profile:", err)
  );
  return appUser;
}

export function parseApkAuthDeepLink(
  rawUrl: string
): { idToken: string; accessToken: string } | null {
  if (!rawUrl || !rawUrl.startsWith("com.pao.thaipao.translator://auth")) {
    return null;
  }
  const hashIdx = rawUrl.indexOf("#");
  const queryIdx = rawUrl.indexOf("?");
  const paramStr =
    hashIdx >= 0
      ? rawUrl.slice(hashIdx + 1)
      : queryIdx >= 0
        ? rawUrl.slice(queryIdx + 1)
        : "";
  const params = new URLSearchParams(paramStr);
  const idToken = params.get("id_token") || "";
  const accessToken = params.get("access_token") || "";
  if (!idToken && !accessToken) {
    return null;
  }
  return { idToken, accessToken };
}

export function decodeApkLoginCode(
  rawInput: string
): { idToken: string; accessToken: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("com.pao.thaipao.translator://")) {
    return parseApkAuthDeepLink(trimmed);
  }

  try {
    const json = atob(trimmed);
    const parsed = JSON.parse(json) as { i?: string; a?: string; idToken?: string; accessToken?: string };
    const idToken = parsed.i || parsed.idToken || "";
    const accessToken = parsed.a || parsed.accessToken || "";
    if (!idToken && !accessToken) return null;
    return { idToken, accessToken };
  } catch {
    return null;
  }
}

export async function signOutUser(): Promise<void> {
  clearSavedUserSession();
  try {
    await firebaseSignOut(auth);
  } catch {
    // Ignore signout error
  }
}
