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
import { APP_PUBLIC_URL } from "./share";

export const ADMIN_EMAIL = "htunofficial9@gmail.com";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export function isOwnerAdmin(user: User | null): boolean {
  return Boolean(
    user?.email &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      user.emailVerified
  );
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

export async function syncUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);
  const payload = {
    uid: user.uid.slice(0, 128),
    displayName: (user.displayName || "Thai-PaO User").slice(0, 100),
    email: (user.email || "").slice(0, 150),
    photoURL: (user.photoURL || "").slice(0, 500),
    lastLoginAt: new Date().toISOString().slice(0, 40),
    platform: Capacitor.isNativePlatform() ? "android" : "web",
  };
  try {
    await setDoc(userRef, payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({
      url: `${APP_PUBLIC_URL}/?apk_auth=1`,
      presentationStyle: "popover",
    });
    return null;
  }

  try {
    const res = await signInWithPopup(auth, googleProvider);
    if (res.user) {
      await syncUserProfile(res.user).catch((err) =>
        console.warn("Could not sync user profile:", err)
      );
      return res.user;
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
  const idToken = cred?.idToken || "";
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
): Promise<User> {
  if (!idToken && !accessToken) {
    throw new Error("Missing Google authentication token.");
  }
  const credential = GoogleAuthProvider.credential(
    idToken || null,
    accessToken || null
  );
  const res = await signInWithCredential(auth, credential);
  await syncUserProfile(res.user).catch((err) =>
    console.warn("Could not sync user profile:", err)
  );
  return res.user;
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
  await firebaseSignOut(auth);
}
