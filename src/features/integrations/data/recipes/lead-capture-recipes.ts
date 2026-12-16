import type { AppRecipe } from "@/integrations/types/app-recipe";

/**
 * Lead capture apps that connect by consent, live since 2026-12-15
 * (onchain-backend PR 1216): Meta Lead Ads and Calendly. They sit in Sources
 * under "Lead capture", after Google Lead Ads. Static data, safe to import
 * anywhere.
 *
 * The card ids stay as they were on the Soon cards; the backend connector
 * ids differ for Meta (`meta_lead_ads`), see `APP_CONNECTOR`.
 */
export const LEAD_CAPTURE_RECIPES: readonly AppRecipe[] = [
  {
    id: "meta-lead-ads",
    name: "Meta Lead Ads",
    status: "live",
    domain: "meta.com",
    category: "lead-capture",
    mode: "oauth",
    gives:
      "Every lead from your Facebook and Instagram lead forms arrives as a contact, on the list you choose.",
    whatWeRead: [
      "Your Pages and their lead forms, and the answers each new lead gives on the Pages you pick.",
    ],
    whatWeWrite: [
      "A lead subscription on each Page you pick, so Meta sends us its new leads. Nothing else.",
    ],
    whoShouldConnect:
      "Someone with the Advertise task on the Facebook Pages that run your lead ads.",
    steps: [
      "Continue with Facebook and approve every permission.",
      "Switch on the Pages whose leads you want.",
      "Pick the list and tags for each lead form.",
    ],
    supportsSetup: false,
    docsUrl:
      "https://www.facebook.com/business/ads/ad-objectives/lead-generation",
  },
  {
    id: "calendly",
    name: "Calendly",
    status: "live",
    domain: "calendly.com",
    category: "lead-capture",
    mode: "oauth",
    gives:
      "Everyone who books a meeting with you arrives as a contact, with their answers to your booking questions.",
    whatWeRead: [
      "Your name, your event types, and each booking you receive with the invitee's answers.",
    ],
    whatWeWrite: [
      "A webhook subscription, so Calendly tells us about new and canceled bookings. Nothing else.",
    ],
    whoShouldConnect:
      "The Calendly user whose bookings you want. Calendly sends bookings to other apps on paid plans only.",
    steps: [
      "Continue with Calendly and approve access.",
      "Pick the list and tags every booking gets.",
      "Add a list or tags per event type if you want more.",
    ],
    supportsSetup: false,
    docsUrl: "https://calendly.com/help/webhooks-overview",
  },
];

/** The backend connector behind a lead capture card, where the ids differ. */
const APP_CONNECTOR: Readonly<Record<string, string>> = {
  "meta-lead-ads": "meta_lead_ads",
};

/** The backend connector id for an app card (`meta-lead-ads` →
 *  `meta_lead_ads`); the card id itself for every other app. */
export const connectorForApp = (appId: string): string =>
  APP_CONNECTOR[appId] ?? appId;

/** The app card for a backend connector id, for the OAuth return
 *  (`connected=meta_lead_ads` reopens `meta-lead-ads`). */
export function appIdForConnector(connector: string): string {
  const hit = Object.entries(APP_CONNECTOR).find(([, c]) => c === connector);
  return hit ? hit[0] : connector;
}
