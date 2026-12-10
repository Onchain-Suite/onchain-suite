import type { InAppEnvironment } from "@/settings/utils/inapp-status";

export const CUSTOM_EVENTS_CURL = `curl -X POST https://api.onchainsuite.com/api/v1/events \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "event": "plan_upgraded",
    "contact": { "walletAddress": "0xabc..." },
    "attributes": { "plan": "pro" },
    "idempotencyKey": "evt_123"
  }'`;

export const INAPP_STATUS_POLL_MS = 15_000;
export const INAPP_COPY_FEEDBACK_MS = 1500;

export interface OriginEnvironmentOption {
  value: InAppEnvironment;
  label: string;
}

export const ORIGIN_ENVIRONMENT_OPTIONS: OriginEnvironmentOption[] = [
  { value: "production", label: "Production" },
  { value: "staging", label: "Staging" },
  { value: "development", label: "Development" },
];

export type InAppPanel = "keys" | "origins" | "identity" | "test";
export type InAppCopyKind = "pk" | "curl" | "secret" | "snippet";
