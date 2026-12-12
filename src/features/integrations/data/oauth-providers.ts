import type { OauthConnector } from "../contracts";

/**
 * What to tell someone before they leave for a provider's consent screen: who
 * on their side can approve it, and what we read. "Reads" follows the scopes
 * and objects the backend reads (onchain-backend oauth-provider.ts and the
 * pull clients, 2026-12-12): Salesforce is the Contact object only. The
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
    reads: "Contacts.",
  },
  intercom: {
    who: "An Intercom workspace admin.",
    reads: "Contacts.",
  },
  mailchimp: {
    who: "A Mailchimp Manager or Admin.",
    reads: "Audiences, tags, and subscribe and unsubscribe status.",
  },
  klaviyo: {
    who: "A Klaviyo user who can approve apps for the account.",
    reads: "Profiles and their consent records.",
  },
  kit: {
    who: "The Kit account owner.",
    reads: "Subscribers and tags.",
  },
  attio: {
    who: "An Attio workspace admin.",
    reads: "People records and lists.",
  },
  beehiiv: {
    who: "A beehiiv workspace Owner or Admin.",
    reads: "Subscribers and their subscription status.",
  },
};
