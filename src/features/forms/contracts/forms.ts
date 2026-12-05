// Capture-form wire types (backend forms API). Types only, no runtime.

/**
 * Field kinds a capture form can collect. Wallet-first: `wallet` is the
 * identity (Connect wallet), the rest are optional channel handles / inputs.
 * `consent` renders the opt-in checkbox.
 */
export type CaptureFieldType =
  "wallet" | "email" | "text" | "x" | "farcaster" | "consent";

/** Presentation config for the hosted form (stored under `settings.display`). */
export interface FormDisplaySettings {
  brandName?: string;
  headline?: string;
  description?: string;
  submitLabel?: string;
  consentLabel?: string;
  successMessage?: string;
  accent?: string;
  /** Show the "verified with a zero-knowledge proof" reassurance line. */
  showZkNote?: boolean;
}

/** A capture form (Email-to-Wallet), as returned by the backend `present()`. */
export interface CaptureForm {
  id: string;
  name: string;
  publicToken: string;
  status: "draft" | "active" | "paused" | "archived" | string;
  fields: CaptureFieldSpec[];
  settings: Record<string, unknown>;
  allowedOrigins: string[];
  apiConnected: boolean;
  zkEnabled: boolean;
  tag: string | null;
  /** Audience list (segment) every capture is added to. */
  listId: string | null;
  submissionCount: number;
  lastSubmissionAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Public submit URL + copy-paste embed snippet. */
  submitUrl: string;
  embedCode: string;
}

export interface CaptureFieldSpec {
  key: string;
  label?: string;
  type?: CaptureFieldType;
  required?: boolean;
  /**
   * 1-based step this field belongs to on a multi-step form. Absent = step 1,
   * so single-step forms and every pre-existing form stay valid unchanged. The
   * field list stays flat (one array); `step` just groups it for the builder
   * tabs and the renderer's Next/Back pagination.
   */
  step?: number;
}

/** One captured submission (list view / Submissions tab). */
export interface FormSubmission {
  id: string;
  formId: string;
  /** Wallet-first: the primary identity for the submission. */
  walletAddress: string | null;
  /** Per-field captured values, keyed by field key (email, x, farcaster…). */
  data: Record<string, unknown>;
  /** Channels the wallet linked through this form. */
  channels: string[];
  /** Whether the wallet signature / ZK proof verified. */
  verified: boolean;
  createdAt: string;
}

export interface SubmissionsPage {
  items: FormSubmission[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateFormInput {
  name: string;
  tag?: string;
  /** Audience list (segment) every capture joins; null/omit = unbound. */
  listId?: string | null;
  allowedOrigins?: string[];
  fields?: CaptureFieldSpec[];
  settings?: Record<string, unknown>;
  zkEnabled?: boolean;
}

export interface UpdateFormInput {
  name?: string;
  tag?: string | null;
  listId?: string | null;
  allowedOrigins?: string[];
  fields?: CaptureFieldSpec[];
  settings?: Record<string, unknown>;
  status?: string;
  zkEnabled?: boolean;
}

/** Paging for the Submissions tab. */
export interface SubmissionsPageParams {
  page?: number;
  limit?: number;
}
