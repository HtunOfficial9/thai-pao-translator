import {
  createApiError,
  DEFAULT_RETRY_DELAYS_MS,
  isAbortError,
  withRetryBackoff,
} from "./retry";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

const REQUEST_TIMEOUT_MS = 35000;

export interface PostApiOptions {
  signal?: AbortSignal;
  maxRetries?: number;
  retryDelaysMs?: number[];
  timeoutMs?: number;
  onRetry?: (attempt: number, delayMs: number, err: unknown) => void;
}

export async function postApiJson<T>(
  path: string,
  body: Record<string, unknown>,
  fallbackMessage: string,
  options: PostApiOptions = {}
): Promise<T> {
  const {
    signal: callerSignal,
    maxRetries = 2,
    retryDelaysMs = DEFAULT_RETRY_DELAYS_MS,
    timeoutMs = REQUEST_TIMEOUT_MS,
    onRetry,
  } = options;

  const sendOnce = async (): Promise<T> => {
    if (callerSignal?.aborted) {
      throw createApiError("REQUEST_CANCELLED", undefined, false, "ABORTED");
    }

    const controller = new AbortController();
    let timedOut = false;
    let timer: number | undefined;

    const onCallerAbort = () => {
      controller.abort();
    };
    callerSignal?.addEventListener("abort", onCallerAbort, { once: true });

    let resp: Response;
    try {
      timer = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      resp = await fetch(apiUrl(path), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      if (callerSignal?.aborted && !timedOut) {
        throw createApiError("REQUEST_CANCELLED", undefined, false, "ABORTED");
      }

      const raw =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "";

      if (timedOut || raw === "REQUEST_TIMEOUT" || raw.includes("aborted") || raw.includes("AbortError")) {
        throw createApiError(
          "Translation request timed out. The server is temporarily busy — please tap Retry.",
          504,
          true
        );
      }

      if (
        raw.includes("Failed to fetch") ||
        raw.includes("NetworkError") ||
        raw.includes("Load failed") ||
        raw.includes("Unable to resolve host") ||
        raw.includes("No address associated with hostname") ||
        raw.includes("Failed to connect") ||
        raw.includes("Network is unreachable") ||
        raw.includes("Software caused connection abort") ||
        raw.includes("timed out")
      ) {
        throw createApiError(
          "Cannot connect to the translation server. Please check your Wi-Fi or mobile data connection and tap Retry.",
          undefined,
          true
        );
      }

      throw createApiError(raw || fallbackMessage, undefined, false);
    } finally {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
      callerSignal?.removeEventListener("abort", onCallerAbort);
    }

    return parseApiJson<T>(resp, fallbackMessage);
  };

  try {
    return await withRetryBackoff(sendOnce, {
      maxRetries,
      delaysMs: retryDelaysMs,
      signal: callerSignal,
      onRetry,
    });
  } catch (err) {
    if (isAbortError(err)) {
      throw err;
    }
    throw err;
  }
}

export async function parseApiJson<T>(resp: Response, fallbackMessage: string): Promise<T> {
  const rawText = await resp.text();

  let data: (T & { error?: string }) | null = null;
  if (rawText && rawText.trim()) {
    try {
      data = JSON.parse(rawText) as T & { error?: string };
    } catch {
      data = null;
    }
  }

  const isTransientStatus =
    resp.status === 502 || resp.status === 503 || resp.status === 504 || resp.status === 429;

  if (data !== null) {
    if (!resp.ok) {
      throw createApiError(
        data.error || fallbackMessage,
        resp.status,
        isTransientStatus
      );
    }
    return data;
  }

  if (resp.status === 502 || resp.status === 503 || resp.status === 504) {
    throw createApiError(
      "Translation server is temporarily busy. Please tap Retry.",
      resp.status,
      true
    );
  }

  if (!resp.ok) {
    throw createApiError(
      `${fallbackMessage} (HTTP ${resp.status}). Make sure the app is published in AI Studio (Publish button).`,
      resp.status,
      isTransientStatus
    );
  }

  throw createApiError(
    "Translation server is restarting or returned an unexpected response. Please tap Retry.",
    503,
    true
  );
}
