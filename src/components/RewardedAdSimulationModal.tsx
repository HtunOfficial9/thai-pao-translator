import React, { useState, useEffect } from "react";
import { Play, X, ShieldAlert, Award, Sparkles, CheckCircle2 } from "lucide-react";

interface RewardedAdSimulationModalProps {
  isOpen: boolean;
  onReward: () => void;
  onDismissWithoutReward: () => void;
}

export const RewardedAdSimulationModal: React.FC<RewardedAdSimulationModalProps> = ({
  isOpen,
  onReward,
  onDismissWithoutReward,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5);
  const [isRewarded, setIsRewarded] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setSecondsRemaining(5);
      setIsRewarded(false);
      return;
    }

    setSecondsRemaining(5);
    setIsRewarded(false);

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsRewarded(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isRewarded) {
      onReward();
    } else {
      onDismissWithoutReward();
    }
  };

  const progressPercent = Math.min(100, Math.round(((5 - secondsRemaining) / 5) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-white">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-amber-500/20 border border-amber-500/40 text-amber-300">
              AD · ကြော်ငြာ
            </span>
            <span className="text-xs font-semibold text-slate-300">
              Rewarded Video
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            title="ပိတ်မည်"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Player Mockup */}
        <div className="relative aspect-video bg-gradient-to-br from-emerald-950 via-slate-900 to-blue-950 flex flex-col items-center justify-center p-6 text-center overflow-hidden">
          {/* Animated background glow */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-400 via-transparent to-transparent animate-pulse" />

          {isRewarded ? (
            <div className="relative z-10 flex flex-col items-center gap-2 animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-sm font-bold text-emerald-300">
                Reward ရရှိပါပြီ!
              </p>
              <p className="text-[11px] text-slate-300 max-w-xs">
                ဘာသာစကား ၄ မျိုးလုံး (Pa'O, Thai, Myanmar, Shan) အတွက် ဘာသာပြန်ချက်များ ပွင့်သွားပါပြီ။
              </p>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-400 shadow-md">
                <Play className="w-6 h-6 fill-amber-400" />
              </div>
              <p className="text-sm font-bold text-white tracking-wide">
                Thai-PaO Sponsor Video
              </p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-white/10 text-xs font-mono font-bold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{secondsRemaining}s ကြည့်ရှုရန်ကျန်</span>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-800">
            <div
              className={`h-full transition-all duration-1000 ${
                isRewarded ? "bg-emerald-500" : "bg-amber-400"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Info & Warning Footer */}
        <div className="p-4 space-y-3 bg-slate-900/90 text-left">
          {!isRewarded ? (
            <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-950/40 border border-amber-800/50 text-amber-200 text-xs">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <div className="leading-relaxed text-[11px]">
                <strong className="font-bold text-amber-300 block mb-0.5">သတိပြုရန်:</strong>
                ဗီဒီယို မပြီးမီ စောပိတ်လိုက်ပါက ဘာသာပြန်ချက် ၄ မျိုးလုံး ပွင့်မည်မဟုတ်ပါ။ အဆုံးထိ ကြည့်ရှုပြီးပါက ၄ မျိုးလုံးကို ကြော်ငြာထပ်မံကြည့်ရန်မလိုဘဲ တပြိုင်နက် ရရှိပါမည်။
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-800/50 text-emerald-200 text-xs">
              <Award className="w-4 h-4 shrink-0 text-emerald-400" />
              <span className="text-[11px] font-medium leading-relaxed">
                ကြော်ငြာကို အဆုံးထိ ကြည့်ရှုပြီးပါပြီ။ ဘာသာစကား ၄ မျိုးလုံးအတွက် ရလဒ်များ ထွက်ပေါ်လာပါမည်။
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                isRewarded
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              }`}
            >
              {isRewarded ? "ဘာသာပြန်ချက် ၄ မျိုးလုံး ရယူမည်" : "ကြော်ငြာပိတ်မည် (စောပိတ်)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
