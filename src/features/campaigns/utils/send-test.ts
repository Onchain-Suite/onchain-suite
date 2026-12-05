/** Enough to gate the Send-test button; the backend is the real validator. */
export const isLikelyEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/**
 * Surface the backend reason without the technical "[HTTP nnn]" prefix, and
 * translate the two most common rejections into an action.
 */
export function friendlySendTestError(error: unknown): string {
  const raw = (error instanceof Error ? error.message : "").replace(
    /^\[HTTP \d+\]\s*/,
    ""
  );
  if (/verified|SENDER_NOT_VERIFIED|fallback sender/i.test(raw)) {
    return "Test not sent: choose a verified sender first (Settings → Sending). Test emails can't go from the platform fallback address.";
  }
  if (/content|empty|body|render|template/i.test(raw)) {
    return "Test not sent: add email content or pick a template before sending a test.";
  }
  return raw || "Couldn't send the test email.";
}
