import { useState, useEffect, useCallback } from "react";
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
  signOutUser,
  OperationType,
  handleFirestoreError,
} from "../lib/firebase";
import { getRedirectResult } from "firebase/auth";
import { HistoryItem } from "../types/translator";

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudHistory, setCloudHistory] = useState<HistoryItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Monitor Auth state and check redirect result
  useEffect(() => {
    getRedirectResult(auth)
      .then(async (result) => {
        if (result?.user) {
          const user = result.user;
          const userRef = doc(db, "users", user.uid);
          try {
            await setDoc(
              userRef,
              {
                uid: user.uid,
                displayName: user.displayName || "Thai-PaO User",
                email: user.email || "",
                photoURL: user.photoURL || "",
                lastLoginAt: new Date().toISOString(),
              },
              { merge: true }
            );
          } catch (err) {
            console.error("Failed to save user profile:", err);
          }
        }
      })
      .catch((err) => {
        console.error("Redirect result error:", err);
      });

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setCloudHistory([]);
      }
    });
    return () => unsubscribe();
  }, []);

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
      await signInWithGoogle();
    } catch (err: any) {
      const msg = err?.message || "Google Sign-In failed.";
      setAuthError(msg);
      throw err;
    }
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
      const historyPath = `users/${user.uid}/history/${item.id}`;
      try {
        setIsSyncing(true);
        const itemRef = doc(db, "users", user.uid, "history", item.id);
        await setDoc(
          itemRef,
          {
            id: item.id,
            userId: user.uid,
            mode: item.mode,
            sourceLang: item.sourceLang,
            targetLang: item.targetLang,
            tone: item.tone,
            sourceText: item.result.sourceText,
            detectedLanguage: item.result.detectedLanguage || "",
            translatedText: item.result.translatedText,
            phonetic: item.result.phonetic || "",
            wordBreakdown: item.result.wordBreakdown || [],
            culturalNote: item.result.culturalNote || "",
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
    cloudHistory,
    isSyncing,
    authError,
    loginWithGoogle,
    logout,
    saveHistoryToCloud,
    deleteHistoryFromCloud,
    clearAllHistoryFromCloud,
  };
}
