import { readApiFailure } from "./api-errors";

/**
 * A failed call's message for a toast: what the server said, else the error's
 * own message, else the fallback.
 */
export function errorMessage(error: unknown, fallback: string): string {
  const served = readApiFailure(error).message;
  if (served) return served;
  return error instanceof Error && error.message ? error.message : fallback;
}
