import type { AxiosError } from "axios";

import { isJsonObject } from "@/lib/utils";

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
  if (typeof obj.message === "string" && obj.message.trim().length > 0) {
    return obj.message;
  }
  return undefined;
};

export const extractErrorMessage = (error: unknown, fallback: string) => {
  const err = error as AxiosError<unknown>;
  const data = err.response?.data;
  let message: string | undefined;
  if (isJsonObject(data)) {
    if (isJsonObject(data.error)) message = messageFromObject(data.error);
    message = message ?? messageFromObject(data);
  } else if (typeof data === "string" && data.trim().length > 0) {
    message = data;
  }
  message = message ?? err.message;
  return typeof message === "string" && message.trim().length > 0
    ? message
    : fallback;
};
