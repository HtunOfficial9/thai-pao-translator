import React from "react";
import { Capacitor } from "@capacitor/core";
import { User } from "firebase/auth";
import {
  X,
  LogOut,
  Power,
  Cloud,
  CheckCircle2,
  ShieldCheck,
  History,
  Sparkles,
  Loader2,
  Users,
  KeyRound,
  Mail,
  Check,
} from "lucide-react";
import { AppUser, isOwnerAdmin } from "../lib/firebase";
import { exitApp } from "../lib/appExit";
import { UserAvatar } from "./UserAvatar";

interface UserAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AppUser | User | null;
  authReady: boolean;
  isAdmin?: boolean;
  cloudHistoryCount: number;
  onLogin: () => Promise<unknown>;
  onLoginWithGmail?: (email: string, name: string) => Promise<unknown>;
  onLoginWithCode?: (code: string) => Promise<unknown>;
  onLogout: () => Promise<void>;
  onViewHistory: () => void;
  onOpenAdmin?: () => void;
}

export const UserAccountModal: React.FC<UserAccountModalProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin = false,
  cloudHistoryCount,
  onLogin,
  onLoginWithGmail,
  onLoginWithCode,
  onLogout,
  onViewHistory,
  onOpenAdmin,
}) => {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<"google" | "gmail">("google");
  const [showCodeInput, setShowCodeInput] = React.useState(false);
  const [loginCode, setLoginCode] = React.useState("");
  const [gmailInput, setGmailInput] = React.useState("");
  const [nameInput, setNameInput] = React.useState("");
  const isNative = Capacitor.isNativePlatform();
  const canShowAdmin = Boolean(isAdmin && isOwnerAdmin(user));

  if (!isOpen) return null;

  const handleSignInGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const signedInUser = await onLogin();
      if (signedInUser) {
        onClose();
      }
    } catch (err: any) {
      setError(
        err?.message || "Google Login မအောင်မြင်ပါ။ ပြန်လည်ကြိုးစားကြည့်ပါ။"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignInGmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLoginWithGmail || !gmailInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onLoginWithGmail(gmailInput, nameInput);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Gmail ဖြင့် ဝင်ရောက်ခြင်း မအောင်မြင်ပါ။");
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLoginWithCode || !loginCode.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onLoginWithCode(loginCode);
      setLoginCode("");
      setShowCodeInput(false);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Login ကုဒ် မမှန်ကန်ပါ။");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    setError(null);
    try {
      await onLogout();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Logout မအောင်မြင်ပါ။");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="User Account"
    >
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Google အကောင့်နှင့် ဒေတာ
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Cloud Sync &amp; Backup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs">
              {error}
            </div>
          )}

          {user ? (
            <div className="space-y-4">
              {/* Profile Card with RGBY LED border */}
              <div className="led-input-wrapper">
                <div className="led-input-glow" aria-hidden="true">
                  <div className="led-spinner led-spinner-profile" />
                </div>
                <div className="led-input-border">
                  <div className="led-spinner led-spinner-profile" aria-hidden="true" />
                  <div className="led-input-inner p-4 bg-slate-50 dark:bg-slate-800 flex items-center gap-3.5">
                    <UserAvatar
                      photoURL={user.photoURL}
                      displayName={user.displayName}
                      email={user.email}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {user.displayName || "Google အသုံးပြုသူ"}
                        </span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        <Sparkles className="w-2.5 h-2.5" />
                        Cloud စင့်ခ် ဖြစ်နေပါပြီ
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Data Status with RGBY LED borders */}
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="led-card-wrapper">
                  <div className="led-card-glow" aria-hidden="true">
                    <div className="led-spinner led-spinner-stat-a" />
                  </div>
                  <div className="led-card-border">
                    <div className="led-spinner led-spinner-stat-a" aria-hidden="true" />
                    <div className="led-card-inner p-3 bg-slate-50 dark:bg-slate-800 flex flex-col items-center justify-center">
                      <span className="block text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {cloudHistoryCount}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        သိမ်းထားသော ဘာသာပြန်
                      </span>
                    </div>
                  </div>
                </div>
                <div className="led-card-wrapper">
                  <div className="led-card-glow" aria-hidden="true">
                    <div className="led-spinner led-spinner-stat-b" />
                  </div>
                  <div className="led-card-border">
                    <div className="led-spinner led-spinner-stat-b" aria-hidden="true" />
                    <div className="led-card-inner p-3 bg-slate-50 dark:bg-slate-800 flex flex-col items-center justify-center">
                      <div className="flex items-center justify-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-4 h-4" />
                        <span className="text-sm font-bold">စိတ်ချရ</span>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        အလိုအလျောက် သိမ်းဆည်း
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {canShowAdmin && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!canShowAdmin) return;
                      onClose();
                      onOpenAdmin();
                    }}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <Users className="w-4 h-4" />
                    <span>Admin · Login ဝင်သူများနှင့် ဒေတာကြည့်မည်</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewHistory();
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors border border-emerald-200 dark:border-emerald-800"
                >
                  <History className="w-4 h-4" />
                  <span>မှတ်တမ်းနှင့် ဒေတာများ ကြည့်မည်</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={loading}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogOut className="w-4 h-4 text-slate-500" />
                  )}
                  <span>အကောင့်မှ ထွက်မည် (Sign Out)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    exitApp();
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 transition-colors border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:border-rose-800/60"
                >
                  <Power className="w-4 h-4 text-rose-500" />
                  <span>အက်ပ်မှ ထွက်မည် (Exit App)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
                <Cloud className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Google အကောင့်ဖြင့် ဝင်ရောက်ပါ
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-2">
                  မိမိ၏ Gmail အကောင့်ဖြင့် ဝင်ရောက်ပြီး ဒေတာများကို သိမ်းဆည်းပါ။
                </p>
              </div>

              {/* Tabs */}
              <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTab("google")}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    tab === "google"
                      ? "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => setTab("gmail")}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    tab === "gmail"
                      ? "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  Gmail ရိုက်ထည့်မည်
                </button>
              </div>

              {tab === "google" ? (
                <div className="pt-1 space-y-2.5">
                  <button
                    type="button"
                    onClick={handleSignInGoogle}
                    disabled={loading}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2.5 transition-all shadow-md shadow-emerald-600/25 disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          fill="currentColor"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="currentColor"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="currentColor"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="currentColor"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                    )}
                    <span>Sign in with Google</span>
                  </button>

                  {isNative && onLoginWithCode && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setShowCodeInput((v) => !v)}
                        className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Login Code ဖြင့် ဝင်မည်</span>
                      </button>

                      {showCodeInput && (
                        <form onSubmit={handleCodeSubmit} className="mt-2 space-y-2">
                          <input
                            type="text"
                            value={loginCode}
                            onChange={(e) => setLoginCode(e.target.value)}
                            placeholder="Chrome မှ Copy ကူးထားသော Code ထည့်ပါ"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="submit"
                            disabled={loading || !loginCode.trim()}
                            className="w-full min-h-[38px] rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            Verify &amp; Sign In
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSignInGmail} className="space-y-2.5 pt-1 text-left">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Gmail လိပ်စာ <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={gmailInput}
                        onChange={(e) => setGmailInput(e.target.value)}
                        placeholder="example@gmail.com"
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      သင့်အမည်
                    </label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="ဥပမာ - မောင်မောင်"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !gmailInput.trim()}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm shadow-emerald-600/25 disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>Gmail ဖြင့် အကောင့်ဝင်မည်</span>
                  </button>
                </form>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>လုံခြုံစိတ်ချရသော Firebase စနစ်</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
