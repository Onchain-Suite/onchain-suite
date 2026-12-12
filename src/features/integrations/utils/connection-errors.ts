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

/** The app has never been connected for this workspace (backend, 2026-12-12). */
const NOT_CONNECTED_CODES: ReadonlySet<string> = new Set([
  "SLACK_NOT_CONNECTED",
  "CANVA_NOT_CONNECTED",
  "FIGMA_NOT_CONNECTED",
]);

/** The provider rejected the stored token: connect again. */
const RECONNECT_CODES: ReadonlySet<string> = new Set([
  "SLACK_RECONNECT_REQUIRED",
  "CANVA_RECONNECT_REQUIRED",
  "FIGMA_RECONNECT_REQUIRED",
]);

/** Not connected for this workspace: show Connect, not an error. */
export const isNotConnected = (e: unknown): boolean =>
  e instanceof ConnectionsError && NOT_CONNECTED_CODES.has(e.code);

/** The token was rejected: show Connect with a Reconnect note, not an error. */
export const isReconnectRequired = (e: unknown): boolean =>
  e instanceof ConnectionsError && RECONNECT_CODES.has(e.code);

/** Either way the answer is the Connect panel. */
export const needsConnect = (e: unknown): boolean =>
  isNotConnected(e) || isReconnectRequired(e);
