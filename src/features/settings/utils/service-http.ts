import { isJsonObject } from "@/lib/utils";

/**
 * The one HTTP convention for the settings services (project settings,
 * organization members, push credentials, telegram).
 *
 * Envelope: the backend wraps every response in
 * `{ success, message, data, meta, timestamp }` (ResponseInterceptor). A body
 * carrying a `data` key is an envelope and unwraps to that `data`, so an
 * explicit `data: null` is null, never the whole body. A body without a `data`
 * key (a bare payload, or a handler that returned its own `{ success, ... }`
 * object such as the invite-accept routes) is the payload itself.
 */
export const unwrapEnvelope = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

const nonEmptyString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim().length > 0 ? value : undefined;

const messageFromObject = (
  obj: Record<string, unknown>
): string | undefined => {
  // Alchemy chain rejection
  if (
    obj.code === "UNSUPPORTED_CHAINS" &&
    Array.isArray(obj.unsupportedChains)
  ) {
    const bad = obj.unsupportedChains
      .filter((c): c is string => typeof c === "string")
      .join(", ");
    if (bad) return `Unsupported chains: ${bad}`;
  }
  // Nest validation: message is often a string[] of field errors
  if (Array.isArray(obj.message)) {
    const parts = obj.message.filter((m): m is string => typeof m === "string");
    if (parts.length > 0) return parts.join("; ");
  }
  return nonEmptyString(obj.message) ?? nonEmptyString(obj.error);
};

/** The longest raw response body worth showing as a message. */
const MAX_TEXT_BODY_LENGTH = 200;

/**
 * A raw (non-JSON) body as a message, only when it reads like one: short and
 * not markup. A proxy's HTML error page must never land in a toast.
 */
const plainTextMessage = (body: unknown): string | undefined => {
  const text = nonEmptyString(body);
  if (!text) return undefined;
  if (text.length > MAX_TEXT_BODY_LENGTH) return undefined;
  if (text.trimStart().startsWith("<")) return undefined;
  return text;
};

interface MaybeHttpError {
  message?: unknown;
  response?: { status?: unknown; data?: unknown };
}

/** HTTP status of a failed request, or null for a transport failure. */
export const errorStatus = (error: unknown): number | null => {
  const status = (error as MaybeHttpError | null)?.response?.status;
  return typeof status === "number" ? status : null;
};

/**
 * The message to show for a failed request: the backend's `message` (a string,
 * or a validation array joined with "; "), else its `error` string, from the
 * nested `{ error: { ... } }` object first and the top level second; else a
 * short plain-text body (not HTML, at most 200 characters), the transport
 * message, then `fallback`.
 */
export const extractErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  const err = error as MaybeHttpError | null;
  const data = err?.response?.data;
  let message: string | undefined;
  if (isJsonObject(data)) {
    if (isJsonObject(data.error)) message = messageFromObject(data.error);
    message = message ?? messageFromObject(data);
  } else {
    message = plainTextMessage(data);
  }
  return message ?? nonEmptyString(err?.message) ?? fallback;
};

/** An `Error` carrying the extracted message, with the original as `cause`. */
export const toServiceError = (error: unknown, fallback: string): Error =>
  new Error(extractErrorMessage(error, fallback), { cause: error });
