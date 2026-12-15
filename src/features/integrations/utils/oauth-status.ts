import { isJsonObject } from "@/lib/utils";

import type {
  OauthConnector,
  OauthProviderStatus,
  OauthStatus,
} from "../contracts";

/* The OAuth status read, as the connect panel uses it. Pure: no network. */

const OAUTH_CONNECTORS: readonly OauthConnector[] = [
  "hubspot",
  "salesforce",
  "intercom",
  "mailchimp",
  "klaviyo",
  "kit",
  "attio",
  "beehiiv",
  "zoho",
  "slack",
  "canva",
  "figma",
  "meta_lead_ads",
  "calendly",
];

export const isOauthConnector = (id: string): id is OauthConnector =>
  (OAUTH_CONNECTORS as readonly string[]).includes(id);

/** The status body, keeping only providers this app knows. Anything malformed
 *  is dropped rather than guessed at. */
export function toOauthStatus(raw: unknown): OauthStatus {
  const list =
    isJsonObject(raw) && Array.isArray(raw.providers) ? raw.providers : [];
  const providers: OauthProviderStatus[] = [];
  for (const p of list) {
    if (!isJsonObject(p) || typeof p.connector !== "string") continue;
    if (!isOauthConnector(p.connector)) continue;
    providers.push({
      connector: p.connector,
      available: p.available === true,
      redirectUri: typeof p.redirectUri === "string" ? p.redirectUri : "",
    });
  }
  return { providers };
}

/**
 * Whether a provider can be connected right now. `unknown` covers an older
 * server without the status route (null), a failed read, and a provider the
 * server did not list: the button stays live, as it was before the route.
 */
export type OauthAvailability = "available" | "unavailable" | "unknown";

export function oauthAvailability(
  status: OauthStatus | null | undefined,
  connector: string
): OauthAvailability {
  const entry = status?.providers.find((p) => p.connector === connector);
  if (!entry) return "unknown";
  return entry.available ? "available" : "unavailable";
}
