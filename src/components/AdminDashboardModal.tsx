import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Users,
  Globe,
  X,
} from "lucide-react";
import {
  auth,
  db,
  handleFirestoreError,
  isOwnerAdmin,
  normalizePlatformCategory,
  OperationType,
  PlatformCategory,
} from "../lib/firebase";
import { UserAvatar } from "./UserAvatar";

interface AdminUserRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  lastLoginAt: string;
  lastLoginMs: number;
  platformCategory: PlatformCategory;
  platform?: string;
  lastPlatform?: string;
  source?: string;
}

function toTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const ms = Date.parse(val);
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof val === "object") {
    const obj = val as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === "function") {
      try {
        return obj.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof obj.seconds === "number") {
      return obj.seconds * 1000;
    }
  }
  return 0;
}

interface AdminHistoryRecord {
  id: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  phonetic?: string;
  createdAt: number;
  mode?: string;
}

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
}

const FIRESTORE_CONSOLE_URL =
  "https://console.firebase.google.com/project/credible-study-8g33w/firestore/databases/ai-studio-thaipao-1ef75f46-e44d-429e-b269-046ce6c3b164/data";

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
}) => {
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [usersList, setUsersList] = useState<AdminUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [userHistory, setUserHistory] = useState<AdminHistoryRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const canAccessAdmin = Boolean(isAdmin && isOwnerAdmin(auth.currentUser));

  const loadUsers = useCallback(async () => {
    if (!canAccessAdmin) return;
    setLoadingUsers(true);
    setError(null);
    const usersPath = "users";
    try {
      const usersCol = collection(db, usersPath);
      const countSnap = await getCountFromServer(usersCol);
      setTotalUsers(countSnap.data().count);

      // Avoid orderBy("lastLoginAt") here because Firestore omits docs missing that field.
      const q = query(usersCol, limit(200));
      const snap = await getDocs(q);
      const list: AdminUserRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const lastLoginMs = toTimestampMs(d.lastLoginAt) || toTimestampMs(d.createdAt);
        const lastLoginAt =
          typeof d.lastLoginAt === "string" && d.lastLoginAt
            ? d.lastLoginAt
            : lastLoginMs
              ? new Date(lastLoginMs).toISOString()
              : "";
        list.push({
          uid: docSnap.id,
          displayName: d.displayName || "Thai-PaO User",
          email: d.email || "",
          photoURL: d.photoURL || "",
          lastLoginAt,
          lastLoginMs,
          platformCategory: normalizePlatformCategory(d),
          platform: typeof d.platform === "string" ? d.platform : undefined,
          lastPlatform: typeof d.lastPlatform === "string" ? d.lastPlatform : undefined,
          source: typeof d.source === "string" ? d.source : undefined,
        });
      });
      list.sort((a, b) => b.lastLoginMs - a.lastLoginMs);
      setUsersList(list);
    } catch (err: any) {
      setError("အသုံးပြုသူ ဒေတာများ ဖတ်ယူရာတွင် အခက်အခဲရှိနေပါသည်။");
      try {
        handleFirestoreError(err, OperationType.LIST, usersPath);
      } catch {
        // Logged by handleFirestoreError
      }
    } finally {
      setLoadingUsers(false);
    }
  }, [canAccessAdmin]);

  const loadUserHistory = useCallback(async (u: AdminUserRecord) => {
    if (!canAccessAdmin) return;
    setSelectedUser(u);
    setLoadingHistory(true);
    setUserHistory([]);
    const historyPath = `users/${u.uid}/history`;
    try {
      const q = query(
        collection(db, "users", u.uid, "history"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      const snap = await getDocs(q);
      const items: AdminHistoryRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          sourceLang: d.sourceLang || "",
          targetLang: d.targetLang || "",
          sourceText: d.sourceText || "",
          translatedText: d.translatedText || "",
          phonetic: d.phonetic || "",
          createdAt: d.createdAt || 0,
          mode: d.mode || "text",
        });
      });
      setUserHistory(items);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, historyPath);
      } catch {
        // Logged by handleFirestoreError
      }
    } finally {
      setLoadingHistory(false);
    }
  }, [canAccessAdmin]);

  useEffect(() => {
    if (isOpen && canAccessAdmin) {
      setSelectedUser(null);
      loadUsers();
    } else if (!canAccessAdmin) {
      setSelectedUser(null);
      setUsersList([]);
      setUserHistory([]);
      setTotalUsers(null);
    }
  }, [isOpen, canAccessAdmin, loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [usersList, searchQuery]);

  const platformCounts = useMemo(() => {
    let apk = 0;
    let web = 0;
    let unknown = 0;
    for (const u of usersList) {
      if (u.platformCategory === "apk") apk += 1;
      else if (u.platformCategory === "web") web += 1;
      else unknown += 1;
    }
    return { apk, web, unknown };
  }, [usersList]);

  if (!isOpen || !canAccessAdmin) return null;

  const formatDate = (isoOrMs: string | number) => {
    if (!isoOrMs) return "-";
    try {
      const d = new Date(isoOrMs);
      if (Number.isNaN(d.getTime())) return "-";
      return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "-";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Users & Data"
    >
      <div className="w-full max-w-md max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedUser ? (
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {selectedUser
                  ? selectedUser.displayName
                  : "Admin · အသုံးပြုသူနှင့် ဒေတာ"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {selectedUser
                  ? selectedUser.email
                  : "Login ဝင်ထားသူများနှင့် ဘာသာပြန်မှတ်တမ်း"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!selectedUser && (
              <button
                type="button"
                onClick={loadUsers}
                disabled={loadingUsers}
                aria-label="Refresh users"
                className="w-8 h-8 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingUsers ? "animate-spin" : ""}`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs">
              {error}
            </div>
          )}

          {!selectedUser ? (
            <>
              {/* Stats Summary */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                    <Users className="w-3.5 h-3.5" />
                    <span>စုစုပေါင်း Login ဝင်သူ</span>
                  </div>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {totalUsers ?? usersList.length}
                    <span className="text-xs font-semibold ml-1">ဦး</span>
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>APK / Web ခွဲခြားမှု</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
                    APK: {platformCounts.apk} · Web: {platformCounts.web}
                  </p>
                  {platformCounts.unknown > 0 && (
                    <p className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Unknown / Legacy: {platformCounts.unknown}
                    </p>
                  )}
                </div>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="နာမည် သို့မဟုတ် Gmail ဖြင့် ရှာမည်..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Users List */}
              {loadingUsers ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                  <span>အသုံးပြုသူ စာရင်း ဖတ်နေပါသည်...</span>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Login ဝင်ထားသူ မတွေ့သေးပါ။
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((u) => (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => loadUserHistory(u)}
                      className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-emerald-500/60 hover:bg-emerald-50/30 dark:hover:bg-slate-800 flex items-center gap-3 text-left transition-all"
                    >
                      <UserAvatar
                        photoURL={u.photoURL}
                        displayName={u.displayName}
                        email={u.email}
                        size="md"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {u.displayName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                            {u.platformCategory === "apk" ? (
                              <>
                                <Smartphone className="w-2.5 h-2.5 text-emerald-600" />
                                APK
                              </>
                            ) : u.platformCategory === "web" ? (
                              <>
                                <Globe className="w-2.5 h-2.5 text-blue-500" />
                                Web
                              </>
                            ) : (
                              <>
                                <HelpCircle className="w-2.5 h-2.5 text-slate-400" />
                                Legacy
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {u.email || u.uid}
                        </p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          <span>Last login: {formatDate(u.lastLoginAt)}</span>
                        </p>
                      </div>

                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {/* Firebase Console Direct Link */}
              <a
                href={FIRESTORE_CONSOLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                <span>Firebase Database Console တွင် ကြည့်မည်</span>
              </a>
            </>
          ) : (
            /* Selected User History */
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <History className="w-3.5 h-3.5 text-emerald-600" />
                  ဘာသာပြန်မှတ်တမ်း ({userHistory.length})
                </span>
                <span className="text-[11px]">
                  {selectedUser.platformCategory === "apk"
                    ? "Android APK"
                    : selectedUser.platformCategory === "web"
                      ? "Web"
                      : "Unknown / Legacy"}
                </span>
              </div>

              {loadingHistory ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                  <span>မှတ်တမ်းများ ဖတ်နေပါသည်...</span>
                </div>
              ) : userHistory.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/70 dark:border-slate-800">
                  ဤအသုံးပြုသူတွင် သိမ်းထားသော ဘာသာပြန်မှတ်တမ်း မရှိသေးပါ။
                </div>
              ) : (
                <div className="space-y-2">
                  {userHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                        <span>
                          {item.sourceLang} → {item.targetLang} ({item.mode})
                        </span>
                        <span className="text-slate-400 font-normal">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200 break-words">
                        {item.sourceText}
                      </p>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 break-words">
                        {item.translatedText}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
