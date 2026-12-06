// Sender domains & identities API family (docs/backend.md - "Sender domains &
// identities - frontend integration guide"). Types only.

export type SenderIdentityStatus = "verified" | "pending" | "failed";

/** Normalized org sender identity - the only shape components consume. */
export interface SenderIdentity {
  id: string;
  email: string;
  name: string;
  domain: string;
  dkim: boolean;
  spf: boolean;
  status: SenderIdentityStatus;
  isDefault: boolean;
}

export interface DomainAuthState {
  dkim?: boolean;
  spf?: boolean;
  status?: SenderIdentityStatus;
}

/** Per-domain authentication rollup keyed by domain name. */
export type DomainAuthMap = Map<string, DomainAuthState>;

/** Raw-ish domain row from `GET /domain` / `POST /domain`. */
export interface SenderDomainRecord {
  id?: string;
  domain?: string;
  status?: string;
  verificationRecords?: unknown;
  [key: string]: unknown;
}

/** One DNS record a provider asks the user to publish. */
export interface DomainProvisionRecord {
  host: string;
  type: string;
  value: string;
  valid?: boolean;
}

/** One provider's records from `POST /domain/{id}/provision`. */
export interface DomainProvisionProvider {
  provider: "sendgrid" | "ses" | "acs" | string;
  status: "authenticating" | "skipped" | "error" | string;
  records: DomainProvisionRecord[];
  reason?: string;
}

/** `POST /domain/{id}/provision` - every configured provider's DNS together. */
export interface DomainProvisionResult {
  domain: string;
  providers: DomainProvisionProvider[];
}

export interface DomainStatusResponse {
  status?: string;
  dkim?: unknown;
  spf?: unknown;
  [key: string]: unknown;
}

export interface CreateSenderIdentityBody {
  email: string;
  name?: string;
}
