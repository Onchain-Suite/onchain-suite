export type PushProvider = "apns" | "fcm";

/** Non-secret APNs config the API echoes back. */
export interface ApnsConfig {
  keyId: string;
  teamId: string;
  bundleId: string;
  sandbox: boolean;
}

/** Non-secret FCM config the API echoes back (extracted from the JSON). */
export interface FcmConfig {
  projectId?: string;
  clientEmail?: string;
}

export interface PushCredential {
  provider: PushProvider;
  config: (ApnsConfig | FcmConfig) & Record<string, unknown>;
  /** Short hash of the installed key so it's identifiable without exposing it. */
  fingerprint: string;
  verified: boolean;
  verifiedAt: string | null;
  /** Verbatim provider error when `verified` is false. */
  lastError: string | null;
  updatedAt: string;
}

export interface ApnsInput {
  /** The `.p8` file contents (read as text). */
  privateKey: string;
  keyId: string;
  teamId: string;
  bundleId: string;
  sandbox: boolean;
}

/** The parsed Firebase service-account JSON; the backend extracts what it needs. */
export type FcmInput = Record<string, unknown>;
