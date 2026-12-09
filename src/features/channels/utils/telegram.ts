/**
 * When Telegram opt-ins were turned on, read off the saved connection. The
 * backend keeps `config.webhookRegisteredAt` (ISO) on the telegram connection
 * until the bot is reconnected (backend #1144, 2026-12-09). Null when they are
 * not on, or the value is not a date.
 */
export function telegramOptInSince(
  connection: { config: Record<string, unknown> } | null | undefined
): Date | null {
  const raw = connection?.config.webhookRegisteredAt;
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const at = new Date(raw);
  return Number.isNaN(at.getTime()) ? null : at;
}
