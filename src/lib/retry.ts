export type UiErrorLang = "pao" | "my" | "en";
export type FriendlyErrorKind = "busy" | "network" | "general";

export const DEFAULT_RETRY_DELAYS_MS = [1000, 2500];

export interface ApiRequestError extends Error {
  status?: number;
  retryable?: boolean;
  code?: string;
}

export function createApiError(
  message: string,
  status?: number,
  retryable?: boolean,
  code?: string
): ApiRequestError {
  const err = new Error(message) as ApiRequestError;
  err.name = "ApiRequestError";
  if (typeof status === "number") err.status = status;
  if (typeof retryable === "boolean") err.retryable = retryable;
  if (code) err.code = code;
  return err;
}

export function isAbortError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === "object" && (err as { name?: string }).name === "AbortError") {
    return true;
  }
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return msg === "REQUEST_CANCELLED" || msg === "AbortError";
}

export function extractErrorStatus(err: unknown): number | undefined {
  if (err && typeof err === "object") {
    const status = (err as { status?: unknown }).status;
    if (typeof status === "number" && Number.isFinite(status)) {
      return status;
    }
  }
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const match = msg.match(/\bHTTP[_\s]+(\d{3})\b/i);
  if (match) {
    return Number(match[1]);
  }
  return undefined;
}

export function isRetryableError(err: unknown): boolean {
  if (isAbortError(err)) return false;

  if (err && typeof err === "object") {
    const flagged = (err as ApiRequestError).retryable;
    if (typeof flagged === "boolean") {
      return flagged;
    }
    const code = String((err as { code?: unknown }).code || "").toLowerCase();
    if (
      code === "unavailable" ||
      code === "deadline-exceeded" ||
      code === "resource-exhausted" ||
      code === "internal" ||
      code === "aborted"
    ) {
      return true;
    }
    if (
      code === "permission-denied" ||
      code === "unauthenticated" ||
      code === "invalid-argument" ||
      code === "not-found"
    ) {
      return false;
    }
  }

  const status = extractErrorStatus(err);
  if (status !== undefined) {
    if (status === 502 || status === 503 || status === 504 || status === 429 || status === 408) {
      return true;
    }
    if (status >= 400 && status < 500) {
      return false;
    }
  }

  const msg = (
    err instanceof Error ? err.message : typeof err === "string" ? err : ""
  ).toLowerCase();

  if (!msg) return false;

  return (
    msg.includes("503") ||
    msg.includes("502") ||
    msg.includes("504") ||
    msg.includes("service unavailable") ||
    msg.includes("unavailable") ||
    msg.includes("temporarily busy") ||
    msg.includes("high demand") ||
    msg.includes("waking up") ||
    msg.includes("overloaded") ||
    msg.includes("timed out") ||
    msg.includes("request_timeout") ||
    msg.includes("timeout") ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("unable to resolve host") ||
    msg.includes("failed to connect") ||
    msg.includes("network is unreachable") ||
    msg.includes("software caused connection abort") ||
    msg.includes("cannot connect to the translation server") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("the client is offline")
  );
}

export function classifyErrorKind(err: unknown): FriendlyErrorKind {
  const status = extractErrorStatus(err);
  if (status === 502 || status === 503 || status === 504 || status === 429 || status === 408) {
    return "busy";
  }

  const msg = (
    err instanceof Error ? err.message : typeof err === "string" ? err : ""
  ).toLowerCase();

  if (
    msg.includes("503") ||
    msg.includes("502") ||
    msg.includes("504") ||
    msg.includes("service unavailable") ||
    msg.includes("unavailable") ||
    msg.includes("temporarily busy") ||
    msg.includes("high demand") ||
    msg.includes("waking up") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("timed out") ||
    msg.includes("timeout")
  ) {
    return "busy";
  }

  if (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("cannot connect") ||
    msg.includes("connection") ||
    msg.includes("offline") ||
    msg.includes("unreachable")
  ) {
    return "network";
  }

  return "general";
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createApiError("REQUEST_CANCELLED", undefined, false, "ABORTED"));
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createApiError("REQUEST_CANCELLED", undefined, false, "ABORTED"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export interface RetryBackoffOptions {
  maxRetries?: number;
  delaysMs?: number[];
  signal?: AbortSignal;
  shouldRetry?: (err: unknown) => boolean;
  onRetry?: (attempt: number, delayMs: number, err: unknown) => void;
}

export async function withRetryBackoff<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryBackoffOptions = {}
): Promise<T> {
  const {
    maxRetries = 2,
    delaysMs = DEFAULT_RETRY_DELAYS_MS,
    signal,
    shouldRetry = isRetryableError,
    onRetry,
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (signal?.aborted) {
      throw createApiError("REQUEST_CANCELLED", undefined, false, "ABORTED");
    }

    try {
      return await operation(attempt);
    } catch (err) {
      lastError = err;
      if (isAbortError(err) || signal?.aborted) {
        throw err;
      }

      const canRetry = attempt < maxRetries && shouldRetry(err);
      if (!canRetry) {
        throw err;
      }

      const fallbackDelay = Math.round(1000 * Math.pow(2.5, attempt));
      const delayMs = delaysMs[attempt] ?? fallbackDelay;
      onRetry?.(attempt + 1, delayMs, err);
      await sleepWithAbort(delayMs, signal);
    }
  }

  throw lastError;
}

export function resolveUiErrorLang(
  targetLang?: string,
  sourceLang?: string
): UiErrorLang {
  if (targetLang === "pao" || sourceLang === "pao") return "pao";
  if (targetLang === "my" || sourceLang === "my") return "my";
  return "en";
}

export interface LocalizedErrorCopy {
  title: string;
  message: string;
  retryLabel: string;
}

export function getLocalizedErrorCopy(
  kind: FriendlyErrorKind,
  lang: UiErrorLang,
  fallbackDetail?: string
): LocalizedErrorCopy {
  if (lang === "pao") {
    if (kind === "busy") {
      return {
        title: "ဆာဗာႏယိုခါ မာꩻထာꩻမာꩻအာငါႏဒျာႏဩ",
        message:
          "ဆာဗာႏယိုခါ လိုꩻသုင်ꩻအာငါႏတဲင် ခွိုင်းတဆင်ႏ ပေါ့ꩻထွူ နျꩻဖျင် \"Retry\" ဩ။",
        retryLabel: "ထွားချာ (Retry)",
      };
    }
    if (kind === "network") {
      return {
        title: "အင်တာနက်လိုင်း ချိတ်ဆက်မှု မရရှိသေးပါ",
        message:
          "Wi-Fi မွေးတဝ်းလဲ့ ဒေတာလိုင်း စစ်ထွူ နျꩻဖျင် \"Retry\" ဩ။",
        retryLabel: "ထွားချာ (Retry)",
      };
    }
    return {
      title: "ဘာႏသာႏပြန်ႏ လꩻတဝ်းဒွိုန်းဩ",
      message:
        fallbackDetail ||
        "ခွိုင်းတဆင်ႏ ပေါ့ꩻထွူ နျꩻဖျင် \"Retry\" ဩ။",
      retryLabel: "ထွားချာ (Retry)",
    };
  }

  if (lang === "my") {
    if (kind === "busy") {
      return {
        title: "ဆာဗာ ခေတ္တအလုပ်များနေပါသည်",
        message:
          "လက်ရှိတွင် ဆာဗာ ခေတ္တမအားလပ်သေးပါသဖြင့် ခဏစောင့်ပြီး \"ပြန်လည်ကြိုးစားမည်\" ကို နှိပ်ပေးပါ။",
        retryLabel: "ပြန်လည်ကြိုးစားမည်",
      };
    }
    if (kind === "network") {
      return {
        title: "အင်တာနက်လိုင်း ချိတ်ဆက်မှု မရရှိသေးပါ",
        message:
          "Wi-Fi သို့မဟုတ် မိုဘိုင်းဒေတာလိုင်းကို စစ်ဆေးပြီး ပြန်လည်ကြိုးစားပေးပါ။",
        retryLabel: "ပြန်လည်ကြိုးစားမည်",
      };
    }
    return {
      title: "ဘာသာပြန်ဆိုခြင်း မအောင်မြင်သေးပါ",
      message:
        fallbackDetail ||
        "ခဏစောင့်ပြီး \"ပြန်လည်ကြိုးစားမည်\" ကို နှိပ်ပေးပါ။",
      retryLabel: "ပြန်လည်ကြိုးစားမည်",
    };
  }

  if (kind === "busy") {
    return {
      title: "Server is temporarily busy",
      message:
        "The server is temporarily busy right now. Please wait a moment and tap Retry.",
      retryLabel: "Retry",
    };
  }
  if (kind === "network") {
    return {
      title: "Connection issue",
      message:
        "Unable to reach the server right now. Check your Wi-Fi or mobile data and tap Retry.",
      retryLabel: "Retry",
    };
  }
  return {
    title: "Request could not be completed",
    message: fallbackDetail || "Something went wrong. Please tap Retry.",
    retryLabel: "Retry",
  };
}

export function getRetryingStatusText(
  lang: UiErrorLang,
  attempt: number,
  maxRetries = 2
): string {
  if (lang === "pao") {
    return `ဆာဗာႏ အလုပ်အာနေ… နျꩻပြန်ႏချာ (${attempt}/${maxRetries})`;
  }
  if (lang === "my") {
    return `ဆာဗာ ခေတ္တအလုပ်များနေပါသည်… ပြန်စမ်းနေသည် (${attempt}/${maxRetries})`;
  }
  return `Server temporarily busy — retrying (${attempt}/${maxRetries})...`;
}
