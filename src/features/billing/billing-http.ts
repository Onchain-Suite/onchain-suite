import type { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type { BillingServiceOptions } from "./contracts";

/** Internal transport shared by the billing-*.service.ts family files. */

const BILLING_TAG = "onchain:billing-api";

export const pickOrgId = (options?: BillingServiceOptions): string | null => {
  return options?.orgId ?? getSelectedOrganizationId() ?? null;
};

const toFriendlyMessage = (error: unknown): string => {
  const e = error as AxiosError<unknown>;
  const status = e?.response?.status;
  const data = e?.response?.data;
  const nestedError =
    isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
  const serverMessage = isJsonObject(nestedError)
    ? nestedError.message
    : isJsonObject(data)
      ? data.message
      : (e?.message ?? "");
  const nonEmptyServerMessage =
    serverMessage && String(serverMessage).trim().length > 0
      ? String(serverMessage)
      : undefined;
  const lowered = String(serverMessage).toLowerCase();

  if (!status)
    return "Network error. Please check your connection and try again.";
  if (status === 401)
    return "You’re not authenticated. Please sign in again and retry.";
  if (status === 403)
    return "You don’t have permission to perform this action.";
  if (status === 400 && lowered.includes("database error"))
    return "Billing is not available for this organization yet. Please try again later.";
  if (status === 404) return "Billing resource not found.";
  if (status === 409)
    return nonEmptyServerMessage ?? "Request conflict. Please retry.";
  if (status === 422)
    return (
      nonEmptyServerMessage ?? "Validation error. Please review your input."
    );
  if (status === 429)
    return "Too many requests. Please wait a moment and try again.";
  if (status >= 500)
    return "Billing service is temporarily unavailable. Please try again.";
  return nonEmptyServerMessage ?? "Unexpected billing error. Please try again.";
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class SimpleRateLimiter {
  private lastRunAt = 0;
  private chain: Promise<void> = Promise.resolve();

  constructor(private readonly minIntervalMs: number) {}

  schedule<T>(fn: () => Promise<T>): Promise<T> {
    const run = async () => {
      const now = Date.now();
      const waitFor = Math.max(0, this.minIntervalMs - (now - this.lastRunAt));
      if (waitFor > 0) await sleep(waitFor);
      this.lastRunAt = Date.now();
      return fn();
    };

    const next = this.chain.then(run, run) as Promise<T>;
    this.chain = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }
}

const limiter = new SimpleRateLimiter(
  process.env.NODE_ENV === "test" ? 0 : 250
);

const logBillingEvent = (detail: Record<string, unknown>) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BILLING_TAG, { detail }));
  }
};

const shouldRetry = (error: unknown): boolean => {
  const e = error as AxiosError<unknown>;
  if (!e?.response) return true;
  const { status } = e.response;
  return status === 429 || status >= 500;
};

interface RequestWithRetryParams {
  retries?: number;
  retryBaseDelayMs?: number;
}

const requestWithRetry = async <T>(
  config: AxiosRequestConfig,
  opts?: RequestWithRetryParams
): Promise<AxiosResponse<T>> => {
  const retries = opts?.retries ?? 2;
  const retryBaseDelayMs = opts?.retryBaseDelayMs ?? 400;

  let attempt = 0;
  for (;;) {
    try {
      return await apiClient.request<T>(config);
    } catch (err) {
      attempt += 1;
      if (attempt > retries || !shouldRetry(err)) throw err;
      const delay = retryBaseDelayMs * 2 ** (attempt - 1);
      await sleep(delay);
    }
  }
};

export const billingRequest = async <T>(
  config: AxiosRequestConfig,
  options?: BillingServiceOptions
): Promise<T> => {
  const orgId = pickOrgId(options);
  const headers = {
    ...(config.headers ?? {}),
    ...(orgId ? { "x-org-id": orgId } : {}),
    "x-onchain-silent-error": "1",
  };

  const safeMeta = {
    method: String(config.method ?? "GET").toUpperCase(),
    url: String(config.url ?? ""),
    orgIdPresent: !!orgId,
  };

  return limiter.schedule(async () => {
    const startedAt = Date.now();
    try {
      const res = await requestWithRetry<T>({ ...config, headers });
      logBillingEvent({
        ...safeMeta,
        ok: true,
        status: res.status,
        ms: Date.now() - startedAt,
      });
      const envelope = res.data as unknown;
      const data =
        isJsonObject(envelope) && "data" in envelope ? envelope.data : envelope;
      return data as T;
    } catch (error) {
      const e = error as AxiosError<unknown>;
      logBillingEvent({
        ...safeMeta,
        ok: false,
        status: e?.response?.status ?? null,
        ms: Date.now() - startedAt,
      });
      throw new Error(toFriendlyMessage(error), { cause: error });
    }
  });
};
