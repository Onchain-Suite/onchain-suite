export interface TelegramConnection {
  /** Non-secret bot info the API echoes back, e.g. `{ username, botId }`. */
  config: Record<string, unknown>;
  /** Short hash of the installed token so it's identifiable without exposing it. */
  fingerprint: string;
  verified: boolean;
  verifiedAt: string | null;
  /** Verbatim Telegram error when `verified` is false. */
  lastError: string | null;
  updatedAt: string;
}

export interface TelegramOptInLink {
  url: string;
  payload: string;
  expiresInSeconds: number;
}
