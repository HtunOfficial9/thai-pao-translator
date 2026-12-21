import { useState, useEffect, useCallback, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { User, onAuthStateChanged } from "firebase/auth";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  setDoc,
  doc,
  deleteDoc,
  getDocs,
} from "firebase/firestore";
import {
  auth,
  db,
  AppUser,
  signInWithGoogle,
  signInWithGoogleTokens,
  loginWithGmailDirect as libLoginWithGmailDirect,
  loadSavedUserSession,
  clearSavedUserSession,
  parseApkAuthDeepLink,
  decodeApkLoginCode,
  syncUserProfileDoc,
  isOwnerAdmin,
  isVerifiedAdminUser,
  ADMIN_EMAIL,
  signOutUser,
} from "../lib/firebase";
import { withRetryBackoff } from "../lib/retry";
import { HistoryItem } from "../types/translator";

export function useFirebaseAuth() {
  const [user, setUser] = useState<AppUser | User | null>(() => loadSavedUserSession());
  const [authReady, setAuthReady] = useState(false);
  const [authVerifiedAdmin, setAuthVerifiedAdmin] = useState(false);
  const [cloudHistory, setCloudHistory] = useState<HistoryItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isHandlingDeepLink, setIsHandlingDeepLink] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  const handleDeepLinkUrl = useCallback(async (rawUrl: string) => {
    const tokens = parseApkAuthDeepLink(rawUrl);
    if (!tokens) return;
    setIsHandlingDeepLink(true);
    setAuthError(null);
    try {
      await Browser.close().catch(() => {});
      const signedInUser = await signInWithGoogleTokens(
        tokens.idToken,
        tokens.accessToken
      );
      setUser(signedInUser);
      setAuthVerifiedAdmin(isVerifiedAdminUser(auth.currentUser));
    } catch (err: any) {
      setAuthError(
        err?.message || "Google Login token ဖြင့် ဝင်ရောက်ခြင်း မအောင်မြင်ပါ။"
      );
    } finally {
      setIsHandlingDeepLink(false);
    }
  }, []);

  // Monitor Auth state & Android Deep Links with fallback timeout
  useEffect(() => {
    // Fallback safety timeout so app is never stuck on loading screen
    const safetyTimer = setTimeout(() => {
      setAuthReady(true);
    }, 1800);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      clearTimeout(safetyTimer);
      if (currentUser) {
        const appUser: AppUser = {
          uid: currentUser.uid,
          email: currentUser.email || "",
          displayName: currentUser.displayName || "Thai-PaO User",
          photoURL: currentUser.photoURL || "",
          emailVerified: currentUser.emailVerified,
        };
        setUser(appUser);
        setAuthVerifiedAdmin(isVerifiedAdminUser(currentUser));
        if (syncedUidRef.current !== currentUser.uid) {
          syncedUidRef.current = currentUser.uid;
          syncUserProfileDoc(
            currentUser.uid,
            currentUser.email || "",
            currentUser.displayName || "",
            currentUser.photoURL || ""
          ).catch(() => {});
        }
      } else {
        setAuthVerifiedAdmin(false);
        // Only keep saved direct Gmail session for non-admin accounts
        const saved = loadSavedUserSession();
        if (!saved || saved.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
          if (saved) {
            clearSavedUserSession();
          }
          setUser(null);
          syncedUidRef.current = null;
          setCloudHistory([]);
        } else if (syncedUidRef.current !== saved.uid) {
          syncedUidRef.current = saved.uid;
          syncUserProfileDoc(
            saved.uid,
            saved.email,
            saved.displayName || "Thai-PaO User",
            saved.photoURL || ""
          ).catch(() => {});
        }
      }
      setAuthReady(true);
    });

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.getLaunchUrl()
        .then((launch) => {
          if (launch?.url) {
            handleDeepLinkUrl(launch.url);
          }
        })
        .catch(() => {});

      CapApp.addListener("appUrlOpen", (event) => {
        if (event?.url) {
          handleDeepLinkUrl(event.url);
        }
      })
        .then((handle) => {
          listenerHandle = handle;
        })
        .catch(() => {});
    }

    return () => {
      clearTimeout(safetyTimer);
      unsubscribe();
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [handleDeepLinkUrl]);

  // Listen to User Translation History from Firestore
  useEffect(() => {
    if (!authReady || !user) {
      setCloudHistory([]);
      return;
    }

    const historyCol = collection(db, "users", user.uid, "history");
    const q = query(historyCol, orderBy("createdAt", "desc"), limit(60));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: HistoryItem[] = [];
        snapshot.forEach((snapDoc) => {
          const data = snapDoc.data();
          items.push({
            id: snapDoc.id,
            mode: data.mode || "text",
            sourceLang: data.sourceLang,
            targetLang: data.targetLang,
            tone: data.tone || "polite",
            timestamp: data.createdAt || Date.now(),
            result: {
              sourceText: data.sourceText,
              detectedLanguage: data.detectedLanguage || "",
              translatedText: data.translatedText,
              phonetic: data.phonetic || "",
              wordBreakdown: data.wordBreakdown || [],
              culturalNote: data.culturalNote || "",
            },
          });
        });
        setCloudHistory(items);
      },
      (err) => {
        console.warn("Cloud history listener notice:", err.message);
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      if (signedInUser) {
        setUser(signedInUser);
        setAuthVerifiedAdmin(isVerifiedAdminUser(auth.currentUser));
      }
      return signedInUser;
    } catch (err: any) {
      const code = err?.code;
      let msg = "Google Login မအောင်မြင်ပါ။ ပြန်လည်ကြိုးစားပေးပါ သို့မဟုတ် Gmail လိပ်စာဖြင့် ဝင်ရောက်ပါ။";
      if (code === "auth/popup-blocked") {
        msg = "Browser မှ Popup ဖွင့်ခြင်းကို ပိတ်ထားပါသည် (Popup Blocked)။ ကျေးဇူးပြု၍ အောက်ပါ Gmail ဖြင့် တိုက်ရိုက်ဝင်ရောက်နိုင်ပါသည်။";
      } else if (code === "auth/popup-closed-by-user") {
        msg = "အကောင့်ရွေးချယ်မှုကို ပိတ်လိုက်ပါသည်။ ပြန်လည်ကြိုးစားနိုင်ပါသည်။";
      } else if (code === "auth/network-request-failed") {
        msg = "အင်တာနက်လိုင်း ချိတ်ဆက်မှု မရရှိသေးပါ။ လိုင်းစစ်ဆေးပြီး ပြန်လည်ကြိုးစားပါ။";
      } else if (err?.message) {
        msg = err.message;
      }
      setAuthError(msg);
      throw err;
    }
  }, []);

  const loginWithGmail = useCallback(async (email: string, displayName: string) => {
    setAuthError(null);
    try {
      const appUser = await libLoginWithGmailDirect(email, displayName);
      setAuthVerifiedAdmin(false);
      setUser(appUser);
      return appUser;
    } catch (err: any) {
      const msg = err?.message || "Gmail ဖြင့် ဝင်ရောက်ခြင်း မအောင်မြင်ပါ။";
      setAuthError(msg);
      throw err;
    }
  }, []);

  const loginWithApkCode = useCallback(async (rawCode: string) => {
    setAuthError(null);
    const decoded = decodeApkLoginCode(rawCode);
    if (!decoded) {
      const msg = "Login ကုဒ် မမှန်ကန်ပါ။ ကုဒ်ကို သေချာ Copy ကူးပြီး ပြန်ထည့်ပါ။";
      setAuthError(msg);
      throw new Error(msg);
    }
    const signedInUser = await signInWithGoogleTokens(
      decoded.idToken,
      decoded.accessToken
    );
    setUser(signedInUser);
    setAuthVerifiedAdmin(isVerifiedAdminUser(auth.currentUser));
    return signedInUser;
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
      clearSavedUserSession();
      syncedUidRef.current = null;
      setAuthVerifiedAdmin(false);
      setUser(null);
      setCloudHistory([]);
    } catch (err: any) {
      setAuthError(err?.message || "Sign-out failed.");
      throw err;
    }
  }, []);

  const saveHistoryToCloud = useCallback(
    async (item: HistoryItem) => {
      if (!user) return;
      const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128) || `${Date.now()}`;
      try {
        setIsSyncing(true);
        const itemRef = doc(db, "users", user.uid, "history", safeId);
        await withRetryBackoff(
          () =>
            setDoc(
              itemRef,
              {
                id: safeId,
                userId: user.uid,
                mode: item.mode,
                sourceLang: item.sourceLang,
                targetLang: item.targetLang,
                tone: item.tone,
                sourceText: (item.result.sourceText || "").slice(0, 2500),
                detectedLanguage: (item.result.detectedLanguage || "").slice(0, 100),
                translatedText: (item.result.translatedText || "").slice(0, 6000),
                phonetic: (item.result.phonetic || "").slice(0, 6000),
                wordBreakdown: (item.result.wordBreakdown || []).slice(0, 30),
                culturalNote: (item.result.culturalNote || "").slice(0, 2000),
                createdAt: item.timestamp || Date.now(),
                favorite: false,
              },
              { merge: true }
            ),
          { maxRetries: 2, delaysMs: [1000, 2500] }
        );
      } catch (err) {
        console.warn("saveHistoryToCloud notice:", err);
      } finally {
        setIsSyncing(false);
      }
    },
    [user]
  );

  const deleteHistoryFromCloud = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        const itemRef = doc(db, "users", user.uid, "history", id);
        await withRetryBackoff(() => deleteDoc(itemRef), {
          maxRetries: 2,
          delaysMs: [1000, 2500],
        });
      } catch (err) {
        console.warn("deleteHistoryFromCloud notice:", err);
      }
    },
    [user]
  );

  const clearAllHistoryFromCloud = useCallback(async () => {
    if (!user) return;
    try {
      const historyCol = collection(db, "users", user.uid, "history");
      const snap = await withRetryBackoff(
        () => getDocs(query(historyCol, limit(100))),
        { maxRetries: 2, delaysMs: [1000, 2500] }
      );
      const promises = snap.docs.map((d) => deleteDoc(d.ref));
      await Promise.all(promises);
    } catch (err) {
      console.warn("clearAllHistoryFromCloud notice:", err);
    }
  }, [user]);

  return {
    user,
    authReady,
    isLoggedIn: Boolean(user),
    isAdmin: authVerifiedAdmin && isOwnerAdmin(user),
    cloudHistory,
    isSyncing,
    isHandlingDeepLink,
    authError,
    loginWithGoogle,
    loginWithGmail,
    loginWithApkCode,
    logout,
    saveHistoryToCloud,
    deleteHistoryFromCloud,
    clearAllHistoryFromCloud,
  };
}
