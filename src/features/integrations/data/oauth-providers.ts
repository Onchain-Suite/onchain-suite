import type { OauthConnector } from "../contracts";

/**
 * What to tell someone before they leave for a provider's consent screen: who
 * on their side can approve it, and what we read. "Reads" follows the scopes
 * the backend asks for (onchain-backend oauth-provider.ts, 2026-12-12); the
 * migration itself only reads, it never writes back.
 */
export interface OauthProviderCopy {
  who: string;
  reads: string;
}

export const OAUTH_PROVIDER_COPY: Record<OauthConnector, OauthProviderCopy> = {
  hubspot: {
    who: "A HubSpot Super Admin, or a user with App Marketplace access.",
    reads: "Contacts and lists.",
  },
  salesforce: {
    who: "A Salesforce admin. Your org needs API access: Enterprise, Unlimited, Performance or Developer edition, or Professional with the API add-on.",
    reads: "Contacts and leads.",
  },
  intercom: {
    who: "An Intercom workspace admin.",
    reads: "Contacts.",
  },
};
