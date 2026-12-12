import type { AxiosError } from "axios";

import { isJsonObject } from "@/lib/utils";

/* How a failed integrations request reads to the UI. Pure: no network. */

export class ConnectionsError extends Error {
  readonly code: string;
  readonly status: number | null;
  constructor(message: string, code: string, status: number | null) {
    super(message);
    this.name = "ConnectionsError";
    this.code = code;
    this.status = status;
  }
}

export const NOT_DEPLOYED_MESSAGE = "This isn't available on this server yet.";

/**
 * Nest answers an unknown route with `Cannot <METHOD> <path>`; a 404 thrown
 * by a handler (an expired export job, an unknown connection) carries its own
 * message. Only the first means the server lacks the feature.
 */
export function isMissingRoute(message: unknown): boolean {
  return (
    typeof message !== "string" ||
    message.trim() === "" ||
    /^Cannot (GET|POST|PUT|PATCH|DELETE) /.test(message)
  );
}

/** A failed request as a ConnectionsError: the backend's code and message
 *  where it sent one, NOT_DEPLOYED only for a route this server lacks. */
export function toError(e: unknown): ConnectionsError {
  const err = e as AxiosError<unknown>;
  if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
    return new ConnectionsError("Stopped.", "CANCELED", null);
  }
  const status = err?.response?.status ?? null;
  const data = err?.response?.data;
  const nested =
    isJsonObject(data) && isJsonObject(data.error) ? data.error : {};
  const rawMessage =
    nested.message ?? (isJsonObject(data) ? data.message : undefined);
  if (status === 404 && isMissingRoute(rawMessage)) {
    return new ConnectionsError(NOT_DEPLOYED_MESSAGE, "NOT_DEPLOYED", 404);
  }
  const message = Array.isArray(rawMessage)
    ? rawMessage.join(" ")
    : typeof rawMessage === "string" && rawMessage
      ? rawMessage
      : err?.code === "ECONNABORTED"
        ? "The request timed out."
        : (err?.message ?? "Request failed.");
  const code = typeof nested.code === "string" ? nested.code : "REQUEST_FAILED";
  return new ConnectionsError(message, code, status);
}

/** The route is not on this server yet: the UI says "Not available yet". */
export const isNotDeployed = (e: unknown): boolean =>
  e instanceof ConnectionsError && e.code === "NOT_DEPLOYED";

/** Slack rejected the stored token (`SLACK_RECONNECT_REQUIRED`): connect
 *  again rather than show an error. */
export const isReconnectRequired = (e: unknown): boolean =>
  e instanceof ConnectionsError && /RECONNECT_REQUIRED/i.test(e.code);

/**
 * The app is not connected for this workspace (Canva, Figma, Slack). The
 * backend's code is not pinned down yet, so a `*NOT_CONNECTED*` code or a
 * "not connected" message on a 4xx both count.
 */
export function isNotConnected(e: unknown): boolean {
  if (!(e instanceof ConnectionsError)) return false;
  if (/NOT_CONNECTED|NO_CONNECTION/i.test(e.code)) return true;
  return (
    e.status !== null &&
    e.status >= 400 &&
    e.status < 500 &&
    /not connected/i.test(e.message)
  );
}
