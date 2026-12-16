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
  signInWithGoogle,
  signInWithGoogleTokens,
  parseApkAuthDeepLink,
  decodeApkLoginCode,
  syncUserProfile,
  isOwnerAdmin,
  signOutUser,
  OperationType,
  handleFirestoreError,
} from "../lib/firebase";
import { HistoryItem } from "../types/translator";

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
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
    } catch (err: any) {
      setAuthError(
        err?.message || "Google Login token ဖြင့် ဝင်ရောက်ခြင်း မအောင်မြင်ပါ။"
      );
    } finally {
      setIsHandlingDeepLink(false);
    }
  }, []);

  // Monitor Auth state & Android Deep Links
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        if (syncedUidRef.current !== currentUser.uid) {
          syncedUidRef.current = currentUser.uid;
          syncUserProfile(currentUser).catch(() => {});
        }
      } else {
        syncedUidRef.current = null;
        setCloudHistory([]);
      }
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

    const historyPath = `users/${user.uid}/history`;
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
        handleFirestoreError(err, OperationType.LIST, historyPath);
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
      }
      return signedInUser;
    } catch (err: any) {
      const code = err?.code;
      let msg = "Google Login မအောင်မြင်ပါ။";
      if (code === "auth/popup-blocked") {
        msg =
          "Browser မှ Popup ပွင့်ခြင်းကို ပိတ်ထားပါသည် (Popup Blocked)။ Popups ခွင့်ပြုပေးပါ သို့မဟုတ် အောက်ပါ 'အကောင့်မပါဘဲ ဆက်သွားမည်' ဖြင့် အသုံးပြုနိုင်ပါသည်။";
      } else if (code === "auth/popup-closed-by-user") {
        msg = "အကောင့်ရွေးချယ်မှုကို ပိတ်လိုက်ပါသည်။ ပြန်လည်ကြိုးစားနိုင်ပါသည်။";
      } else if (code === "auth/network-request-failed") {
        msg =
          "အင်တာနက်လိုင်း ချိတ်ဆက်မှု မရရှိသေးပါ။ လိုင်းစစ်ဆေးပြီး ပြန်လည်ကြိုးစားပါ။";
      } else if (err?.message) {
        msg = err.message;
      }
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
    return signedInUser;
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err: any) {
      setAuthError(err?.message || "Sign-out failed.");
      throw err;
    }
  }, []);

  const saveHistoryToCloud = useCallback(
    async (item: HistoryItem) => {
      if (!user) return;
      const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128) || `${Date.now()}`;
      const historyPath = `users/${user.uid}/history/${safeId}`;
      try {
        setIsSyncing(true);
        const itemRef = doc(db, "users", user.uid, "history", safeId);
        await setDoc(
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
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, historyPath);
      } finally {
        setIsSyncing(false);
      }
    },
    [user]
  );

  const deleteHistoryFromCloud = useCallback(
    async (id: string) => {
      if (!user) return;
      const historyPath = `users/${user.uid}/history/${id}`;
      try {
        const itemRef = doc(db, "users", user.uid, "history", id);
        await deleteDoc(itemRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, historyPath);
      }
    },
    [user]
  );

  const clearAllHistoryFromCloud = useCallback(async () => {
    if (!user) return;
    const historyPath = `users/${user.uid}/history`;
    try {
      const historyCol = collection(db, "users", user.uid, "history");
      const snap = await getDocs(query(historyCol, limit(100)));
      const promises = snap.docs.map((d) => deleteDoc(d.ref));
      await Promise.all(promises);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, historyPath);
    }
  }, [user]);

  return {
    user,
    authReady,
    isLoggedIn: Boolean(user),
    isAdmin: isOwnerAdmin(user),
    cloudHistory,
    isSyncing,
    isHandlingDeepLink,
    authError,
    loginWithGoogle,
    loginWithApkCode,
    logout,
    saveHistoryToCloud,
    deleteHistoryFromCloud,
    clearAllHistoryFromCloud,
  };
}
