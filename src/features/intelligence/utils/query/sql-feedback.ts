import type { IntelligenceQueryValidateResponse } from "@/features/intelligence/intelligence.service";

const NEEDS_TWEAK = "Query needs a tweak before it can run.";

/** The joined, non-empty validation suggestions, or "" when there are none. */
export const joinValidationSuggestions = (
  suggestions: string[] | undefined
): string =>
  Array.isArray(suggestions)
    ? suggestions.filter((s) => s.trim().length > 0).join(" ")
    : "";

/** Toast text for a validate call that came back `valid: false`. */
export const invalidQueryToast = (
  res: Pick<IntelligenceQueryValidateResponse, "suggestions">
): string => joinValidationSuggestions(res.suggestions) || NEEDS_TWEAK;

/**
 * Inline validation feedback for the SQL editor: a rejected validate call, or
 * a response that says the SQL is invalid. Null when there is nothing to show.
 */
export const toValidationIssue = (
  error: unknown,
  data: IntelligenceQueryValidateResponse | undefined
): string | null => {
  if (error) {
    return error instanceof Error ? error.message : "Failed to validate query";
  }
  if (data && data.valid !== true) {
    return joinValidationSuggestions(data.suggestions) || NEEDS_TWEAK;
  }
  return null;
};
