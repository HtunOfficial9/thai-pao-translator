import React, { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import {
  Check,
  Copy,
  Layers,
  Loader2,
  MessageCircle,
  RefreshCw,
  Share2,
  Sparkles,
  Square,
  Volume2,
  WifiOff,
  Clock,
} from "lucide-react";
import { postApiJson } from "../lib/api";
import {
  classifyErrorKind,
  FriendlyErrorKind,
  getLocalizedErrorCopy,
  getRetryingStatusText,
  isAbortError,
  UiErrorLang,
} from "../lib/retry";
import {
  APP_PUBLIC_URL,
  canTriggerNativeOrWebShare,
  copyTextToClipboard,
  formatTranslationShareText,
  shareContent,
  shareViaMessenger,
} from "../lib/share";
import { LangCode, TranslationResult } from "../types/translator";

export interface TranslationOutputProps {
  targetLang: LangCode;
  result: TranslationResult | null;
  isLoading: boolean;
  error: string | null;
  errorKind?: FriendlyErrorKind | null;
  uiLang?: UiErrorLang;
  retryingAttempt?: number | null;
  onRetry?: () => void;
  allTranslations?: Partial<Record<LangCode, TranslationResult>>;
  prefetchActiveLangs?: LangCode[];
  onSelectTargetLang?: (lang: LangCode) => void;
  isUnlocked?: boolean;
  onUseExtractedAsSource?: (text: string) => void;
}

const ALL_LANGUAGES_INFO: { code: LangCode; name: string; native: string; badge: string }[] = [
  { code: "pao", name: "Pa'O", native: "ပအိုဝ်ႏ", badge: "ပအိုဝ်ႏ" },
  { code: "th", name: "Thai", native: "ภาษาไทย", badge: "ไทย" },
  { code: "my", name: "Myanmar", native: "မြန်မာ", badge: "မြန်မာ" },
  { code: "shn", name: "Shan", native: "လိၵ်ႈတႆး", badge: "တႆး" },
  { code: "lo", name: "Lao", native: "ພາສາລາວ", badge: "လာအို" },
  { code: "kar", name: "Karen", native: "ကညီကျိာ်", badge: "ကရင်" },
  { code: "mnw", name: "Mon", native: "ဘာသာ မန်", badge: "မွန်" },
];

export const TranslationOutput: React.FC<TranslationOutputProps> = ({
  targetLang,
  result,
  isLoading,
  error,
  errorKind = null,
  uiLang = "en",
  retryingAttempt = null,
  onRetry,
  allTranslations,
  prefetchActiveLangs = [],
  onSelectTargetLang,
  isUnlocked = false,
  onUseExtractedAsSource,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedLang, setCopiedLang] = useState<LangCode | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isFetchingAudio, setIsFetchingAudio] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setCopied(false);
    setCopiedLang(null);
    setShareNote(null);
    setTtsError(null);
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (Capacitor.isNativePlatform()) {
      TextToSpeech.stop().catch(() => {});
    }
    setIsSpeaking(false);
    setIsFetchingAudio(false);
  }, [result, targetLang]);

  useEffect(() => {
    return () => {
      if (ttsAbortRef.current) {
        ttsAbortRef.current.abort();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (Capacitor.isNativePlatform()) {
        TextToSpeech.stop().catch(() => {});
      }
    };
  }, []);

  const handleCopy = async (customText?: string, lang?: LangCode) => {
    const textToCopy = customText || result?.translatedText;
    if (!textToCopy) return;
    const ok = await copyTextToClipboard(textToCopy);
    if (ok) {
      if (lang) {
        setCopiedLang(lang);
        window.setTimeout(() => setCopiedLang(null), 1800);
      } else {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    }
  };

  const handleShare = async () => {
    if (!result?.translatedText) return;
    const text = formatTranslationShareText(
      result.sourceText,
      result.translatedText,
      result.phonetic
    );
    const outcome = await shareContent({
      title: "Thai-PaO Translation",
      text,
      url: APP_PUBLIC_URL,
      dialogTitle: "Share translation",
    });
    if (outcome === "copied") {
      setShareNote("Translation copied to clipboard for sharing.");
      window.setTimeout(() => setShareNote(null), 2600);
    }
  };

  const handleMessengerClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!result?.translatedText) {
      e.preventDefault();
      return;
    }
    if (canTriggerNativeOrWebShare()) {
      e.preventDefault();
    }
    const text = formatTranslationShareText(
      result.sourceText,
      result.translatedText,
      result.phonetic
    );
    const outcome = await shareViaMessenger({
      title: "Thai-PaO Translation",
      text,
      url: APP_PUBLIC_URL,
    });
    if (outcome === "copied") {
      setShareNote("Copied translation — paste in Facebook Messenger.");
      window.setTimeout(() => setShareNote(null), 3200);
    }
  };

  const handleToggleSpeak = async () => {
    if (!result?.translatedText) return;

    if (isSpeaking) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (Capacitor.isNativePlatform()) {
        TextToSpeech.stop().catch(() => {});
      }
      setIsSpeaking(false);
      return;
    }

    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
    }
    const controller = new AbortController();
    ttsAbortRef.current = controller;

    setTtsError(null);
    setIsFetchingAudio(true);

    try {
      const data = await postApiJson<{ audioBase64: string; mimeType?: string }>(
        "/api/tts",
        {
          text: result.translatedText,
          language: targetLang,
          phonetic: result.phonetic,
        },
        "Unable to generate audio playback.",
        {
          signal: controller.signal,
          maxRetries: 2,
          retryDelaysMs: [1000, 2500],
        }
      );
      if (controller.signal.aborted) return;

      const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => {
        setIsSpeaking(false);
        setTtsError("Audio playback failed on this device.");
      };
      await audio.play();
      setIsSpeaking(true);
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      if (targetLang === "th") {
        if (Capacitor.isNativePlatform()) {
          try {
            setIsFetchingAudio(false);
            setIsSpeaking(true);
            await TextToSpeech.speak({
              text: result.translatedText,
              lang: "th-TH",
              rate: 0.92,
              pitch: 1.0,
              volume: 1.0,
              category: "ambient",
            });
            setIsSpeaking(false);
            return;
          } catch {
            setIsSpeaking(false);
          }
        }

        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(result.translatedText);
            utterance.lang = "th-TH";
            utterance.rate = 0.92;
            utterance.onend = () => setIsSpeaking(false);
            utterance.onerror = () => {
              setIsSpeaking(false);
              setTtsError("Speech playback is temporarily unavailable.");
            };
            window.speechSynthesis.speak(utterance);
            setIsSpeaking(true);
            return;
          } catch {
            // Fall through to error message
          }
        }
      }
      const kind = classifyErrorKind(err);
      const localized = getLocalizedErrorCopy(
        kind,
        uiLang,
        err instanceof Error ? err.message : undefined
      );
      setTtsError(localized.message);
      setIsSpeaking(false);
    } finally {
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
        setIsFetchingAudio(false);
      }
    }
  };

  const getTargetLabel = (lang: LangCode) => {
    switch (lang) {
      case "th":
        return "Thai · ภาษาไทย";
      case "pao":
        return "Pa'O · ပအိုဝ်ႏ";
      case "my":
        return "Myanmar · မြန်မာဘာသာ";
      case "shn":
        return "Shan · လိၵ်ႈတႆး";
    }
  };

  const targetLabel = getTargetLabel(targetLang);

  // Filter other languages for the multi-translation view
  const otherTranslationsList = ALL_LANGUAGES_INFO.filter((l) => l.code !== targetLang);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[190px] space-y-4">
      <div className="space-y-3.5">
        {/* 4 Translation Tabs Bar (1 Ad = All 4 Unlocked) */}
        {(result || isUnlocked) && (
          <div className="flex flex-col gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <Layers className="w-3.5 h-3.5" />
                <span>ဘာသာပြန် ၄ မျိုး (All 4 Translations):</span>
              </span>
              {isUnlocked && (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/80">
                  <Sparkles className="w-3 h-3" />
                  <span>1 Ad Unlocked</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
              {ALL_LANGUAGES_INFO.map((lang) => {
                const isSelected = targetLang === lang.code;
                const hasData = Boolean(allTranslations?.[lang.code]);

                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onSelectTargetLang?.(lang.code)}
                    className={`min-h-[36px] py-1 px-1 rounded-lg text-xs font-bold transition-all flex flex-col items-center justify-center relative ${
                      isSelected
                        ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span className="truncate w-full text-center text-[11px] sm:text-xs">
                      {lang.native}
                    </span>
                    <span className="text-[9px] font-normal opacity-85 truncate">
                      {lang.name}
                    </span>
                    {hasData && !isSelected && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Translation header with actions */}
        <div className="flex flex-col gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-slate-900 dark:text-slate-100 font-semibold truncate">{targetLabel}</span>
              {result?.detectedLanguage && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">From {result.detectedLanguage}</span>
                </>
              )}
            </div>
          </div>

          {result && !isLoading && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleSpeak}
                disabled={isFetchingAudio}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                {isFetchingAudio ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : isSpeaking ? (
                  <Square className="w-3.5 h-3.5 fill-current text-teal-600 dark:text-teal-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{isSpeaking ? "Stop" : "Listen"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy()}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span className="text-teal-700 dark:text-teal-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>

              <a
                href="https://www.messenger.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleMessengerClick}
                aria-label="Share translation via Facebook Messenger"
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/50 hover:bg-blue-100/70 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Messenger</span>
              </a>
            </div>
          )}
        </div>

        {error && !isLoading && (() => {
          const resolvedKind = errorKind || classifyErrorKind(error);
          const localized = getLocalizedErrorCopy(resolvedKind, uiLang, error);
          return (
            <div
              role="alert"
              className="rounded-xl bg-amber-50/90 dark:bg-slate-800/90 border border-amber-200 dark:border-amber-700/60 p-3.5 sm:p-4 text-xs sm:text-sm text-slate-800 dark:text-slate-100 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                  {resolvedKind === "network" ? (
                    <WifiOff className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {localized.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {localized.message}
                  </p>
                </div>
              </div>
              {onRetry && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onRetry}
                    disabled={isLoading}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{localized.retryLabel}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {isLoading ? (
          <div className="py-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>
                {retryingAttempt
                  ? getRetryingStatusText(uiLang, retryingAttempt)
                  : `Translating into ${targetLabel}...`}
              </span>
            </div>
            <div className="space-y-2">
              <div className="h-6 w-4/5 bg-slate-100 dark:bg-slate-800 rounded-md animate-pulse" />
              <div className="h-4 w-3/5 bg-slate-100 dark:bg-slate-800 rounded-md animate-pulse" />
              <div className="h-12 w-full bg-slate-50 dark:bg-slate-800/60 rounded-lg animate-pulse mt-3" />
            </div>
          </div>
        ) : result ? (
          <div className="space-y-4">
            {result.sourceText && (
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-baseline justify-between gap-2">
                <span className="truncate">
                  Source:{" "}
                  <strong className="font-medium text-slate-700 dark:text-slate-200">
                    {result.sourceText}
                  </strong>
                </span>
                {onUseExtractedAsSource && (
                  <button
                    type="button"
                    onClick={() => onUseExtractedAsSource(result.sourceText)}
                    className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 font-medium underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    Edit text
                  </button>
                )}
              </div>
            )}

            <div className="space-y-2">
              <p
                className={`text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white break-words ${
                  targetLang === "pao" ? "script-pao" : targetLang === "th" ? "script-thai" : ""
                }`}
              >
                {result.translatedText}
              </p>
              {result.phonetic && (
                <p className="text-xs sm:text-sm font-mono-tabular text-emerald-800 dark:text-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900 rounded-lg px-3 py-2">
                  {result.phonetic}
                </p>
              )}
            </div>

            {shareNote && (
              <p className="text-xs text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 rounded-lg px-3 py-2">
                {shareNote}
              </p>
            )}

            {ttsError && (
              <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                {ttsError}
              </p>
            )}

            {result.wordBreakdown && result.wordBreakdown.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Word Breakdown
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.wordBreakdown.slice(0, 5).map((item, idx) => (
                    <div
                      key={`${item.source}-${idx}`}
                      className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 px-2.5 py-2 flex flex-col gap-0.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold text-slate-900 dark:text-slate-100 ${
                            targetLang === "pao" ? "script-pao" : targetLang === "th" ? "script-thai" : ""
                          }`}
                        >
                          {item.target}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.source}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-emerald-800 dark:text-emerald-300">
                        {item.phonetic}
                      </div>
                      {item.note && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {item.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Translation will appear here
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              Type Thai, Pa&apos;O, Myanmar, or Shan text above and tap Translate. 1 rewarded ad unlocks all 4 translations simultaneously.
            </p>
          </div>
        )}
      </div>

      {result?.culturalNote && !isLoading && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-800 dark:text-slate-100">Usage note: </span>
          {result.culturalNote}
        </div>
      )}

      {/* Other 3 translations quick cards preview */}
      {result && !isLoading && isUnlocked && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>အခြား ဘာသာပြန်များ (Unlocked Translations):</span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Click to switch</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {otherTranslationsList.map((lang) => {
              const item = allTranslations?.[lang.code];
              return (
                <div
                  key={lang.code}
                  onClick={() => onSelectTargetLang?.(lang.code)}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:border-emerald-500 cursor-pointer transition-all text-left group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      {lang.native} ({lang.name})
                    </span>
                    {item && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(item.translatedText, lang.code);
                        }}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700"
                        title="Copy"
                      >
                        {copiedLang === lang.code ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  {item ? (
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-2">
                      {item.translatedText}
                    </p>
                  ) : prefetchActiveLangs.includes(lang.code) ? (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Loader2 className="w-3 h-3 animate-spin text-emerald-500" />
                      <span>Loading...</span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tap to translate
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
