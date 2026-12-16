import React, { useState } from "react";
import { Check, Cloud, Copy, ExternalLink, Loader2 } from "lucide-react";
import {
  ApkAuthTokens,
  signInWithGooglePopupForApkBridge,
} from "../lib/firebase";
import { copyTextToClipboard } from "../lib/share";

export const ApkAuthBridgeView: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokens, setTokens] = useState<ApkAuthTokens | null>(null);
  const [copied, setCopied] = useState(false);

  const deepLink = tokens
    ? `com.pao.thaipao.translator://auth#id_token=${encodeURIComponent(tokens.idToken)}&access_token=${encodeURIComponent(tokens.accessToken)}`
    : "";

  const loginCode = tokens
    ? btoa(JSON.stringify({ i: tokens.idToken, a: tokens.accessToken }))
    : "";

  const handleContinueGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithGooglePopupForApkBridge();
      setTokens(result);
      const link = `com.pao.thaipao.translator://auth#id_token=${encodeURIComponent(result.idToken)}&access_token=${encodeURIComponent(result.accessToken)}`;
      window.setTimeout(() => {
        window.location.href = link;
      }, 250);
    } catch (err: any) {
      setError(
        err?.message ||
          "Google Login မအောင်မြင်ပါ။ Popup ခွင့်ပြုပြီး ထပ်မံကြိုးစားကြည့်ပါ။"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
    if (!loginCode) return;
    const ok = await copyTextToClipboard(loginCode);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F6F8F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
          <Cloud className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 font-display">
            Thai-PaO APK Login
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {tokens
              ? `အကောင့်ဝင်ပြီးပါပြီ (${tokens.email || tokens.displayName || "Google User"})။ App ထဲသို့ ပြန်လည်ဝင်ရောက်ပါ။`
              : "Android App အတွင်း Google အကောင့်ဖြင့် ဝင်ရောက်နိုင်ရန် အောက်ပါခလုတ်ကို နှိပ်ပါ။"}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs text-left leading-relaxed">
            {error}
          </div>
        )}

        {!tokens ? (
          <button
            type="button"
            disabled={loading}
            onClick={handleContinueGoogle}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-3 transition-all shadow-lg shadow-emerald-600/30 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
            <span>{loading ? "ချိတ်ဆက်နေပါသည်..." : "Continue with Google"}</span>
          </button>
        ) : (
          <div className="space-y-3">
            <a
              href={deepLink}
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/30"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Thai-PaO App သို့ ပြန်ဝင်မည်</span>
            </a>

            <button
              type="button"
              onClick={handleCopyCode}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Login Code Copy ကူးပြီးပါပြီ</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>App အလိုအလျောက်မပွင့်ပါက Code Copy ကူးမည်</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
