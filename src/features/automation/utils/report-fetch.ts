import { isJsonObject } from "@/lib/utils";

export const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** HTTP status off an axios error, wherever it happens to be nested. */
export const statusOf = (error: unknown): number | null => {
  const err = error as {
    cause?: unknown;
    response?: { status?: unknown };
    status?: unknown;
  };
  const candidate = (err?.response ?? err?.cause ?? err) as {
    response?: { status?: unknown };
    status?: unknown;
  };
  const status = candidate?.response?.status ?? candidate?.status;
  return typeof status === "number" ? status : null;
};

/**
 * Retry only on 429, waiting 2-5s between attempts. Anything else is a real
 * failure and is rethrown immediately.
 */
export const withRateLimitRetry = async <T>(
  fn: () => Promise<T>,
  maxAttempts = 4
): Promise<T> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (statusOf(error) !== 429 || attempt >= maxAttempts - 1) throw error;
      await sleep(2000 + Math.floor(Math.random() * 3000));
    }
  }
};

export const abortIfCancelled = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
};

export const asNumber = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
};

export const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

/** Rows out of a paginated response, whichever envelope the backend used. */
export const pickRows = (response: unknown): unknown[] => {
  if (Array.isArray(response)) return response;
  if (!isJsonObject(response)) return [];
  if (Array.isArray(response.items)) return response.items;
  if (Array.isArray(response.data)) return response.data;
  return [];
};

/** Item count off a paginated response's `meta`, when the backend sends one. */
export const readTotal = (response: unknown): number | null => {
  if (!isJsonObject(response) || !isJsonObject(response.meta)) return null;
  const { totalItems, total } = response.meta;
  if (typeof totalItems === "number" && Number.isFinite(totalItems)) {
    return totalItems;
  }
  if (typeof total === "number" && Number.isFinite(total)) return total;
  return null;
};
