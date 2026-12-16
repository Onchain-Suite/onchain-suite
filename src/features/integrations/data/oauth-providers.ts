import type { OauthConnector } from "../contracts";

/**
 * What to tell someone before they leave for a provider's consent screen: who
 * on their side can approve it, what we read and, for an app that posts or
 * exports, what we do with it. "Reads" follows the scopes and objects the
 * backend reads (onchain-backend oauth-provider.ts and the pull clients,
 * 2026-12-12): Salesforce is the Contact object only. A migration only
 * reads, it never writes back.
 */
export interface OauthProviderCopy {
  who: string;
  reads: string;
  /** What we write or do in the tool. Absent: we only read, never write. */
  writes?: string;
  /**
   * A tool you migrate off can still come in as a CSV when its OAuth app is
   * not set up yet. An app (Slack, Canva, Figma) has no such route, so it
   * says it is not available yet instead.
   */
  csvFallback: boolean;
}

export const OAUTH_PROVIDER_COPY: Record<OauthConnector, OauthProviderCopy> = {
  hubspot: {
    who: "A HubSpot Super Admin, or a user with App Marketplace access.",
    reads: "Contacts and lists.",
    csvFallback: true,
  },
  salesforce: {
    who: "A Salesforce admin. Your org needs API access: Enterprise, Unlimited, Performance or Developer edition, or Professional with the API add-on.",
    reads: "Contacts.",
    csvFallback: true,
  },
  zoho: {
    who: "A Zoho CRM user whose profile can read Contacts and Leads. An administrator sees every record; anyone else brings over only what they can see.",
    reads:
      "Contacts, leads and custom views, with each person's email opt-out.",
    csvFallback: true,
  },
  intercom: {
    who: "An Intercom workspace admin.",
    reads: "Contacts.",
    csvFallback: true,
  },
  slack: {
    who: "Anyone allowed to add apps to your Slack workspace. Some workspaces need an admin to approve it.",
    reads:
      "The names of your public channels, and private ones the app is invited to.",
    writes: "Alert messages, only in the channels you pick.",
    csvFallback: false,
  },
  canva: {
    who: "Anyone with a Canva account that holds the designs you want to use.",
    reads: "Your design titles and thumbnails.",
    writes:
      "Nothing. We export the design you pick as an image for your email.",
    csvFallback: false,
  },
  figma: {
    who: "Anyone who can view the Figma files you want to use.",
    reads:
      "The files you paste a link to: page and frame names, and the frame you pick.",
    writes: "Nothing. We render the frame you pick as an image for your email.",
    csvFallback: false,
  },
  meta_lead_ads: {
    who: "Someone with the Advertise task on the Facebook Pages that run your lead ads.",
    reads:
      "Your Pages, their lead forms, and each new lead's answers on the Pages you pick.",
    writes:
      "Only a subscription on each Page you pick, so Meta sends us its new leads.",
    csvFallback: false,
  },
  calendly: {
    who: "The Calendly user whose bookings you want. Webhooks need a paid Calendly plan.",
    reads:
      "Your name, your event types, and each booking with its answers to your booking questions.",
    writes:
      "Only a webhook subscription, so Calendly tells us about new and canceled bookings.",
    csvFallback: false,
  },
  mailchimp: {
    who: "A Mailchimp Manager or Admin.",
    reads: "Audiences, tags, and subscribe and unsubscribe status.",
    csvFallback: true,
  },
  klaviyo: {
    who: "A Klaviyo user who can approve apps for the account.",
    reads: "Profiles and their consent records.",
    csvFallback: true,
  },
  kit: {
    who: "The Kit account owner.",
    reads: "Subscribers and tags.",
    csvFallback: true,
  },
  attio: {
    who: "An Attio workspace admin.",
    reads: "People records and lists.",
    csvFallback: true,
  },
  beehiiv: {
    who: "A beehiiv workspace Owner or Admin.",
    reads: "Subscribers and their subscription status.",
    csvFallback: true,
  },
};
