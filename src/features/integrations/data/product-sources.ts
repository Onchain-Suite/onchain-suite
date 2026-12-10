import type { DataSource } from "../types/sources";

/**
 * The product-analytics lane of the catalog: event pipes (Segment, PostHog,
 * Mixpanel, Amplitude, RudderStack), our SDK, and attribution (GA4, Formo,
 * Spindl). Split out of ./sources.ts to keep that file within budget; it is
 * spread into SOURCES in place, so the catalog order is unchanged.
 */
export const PRODUCT_SOURCES: DataSource[] = [
  {
    id: "segment",
    domain: "segment.com",
    name: "Segment",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    aka: ["twilio segment", "cdp"],
    gives: "Every event you already define, streamed as it happens",
    by: "OnchainSuite",
    about:
      "Segment already carries every event you have defined. Connecting it is reading work you have done rather than instrumenting anything new. Which is usually the difference between a five-minute setup and an engineering ticket.",
    how: [
      "You add a Webhook destination in Segment that posts to us with your secret key.",
      "Events stream to us as they happen, with their properties intact.",
      "Identify calls become the wallet↔person link where they carry one.",
    ],
    configure:
      "In Segment, add a Webhook destination that posts to the URL below with your secret key.",
  },
  {
    id: "posthog",
    domain: "posthog.com",
    name: "PostHog",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    gives: "Product events and person profiles, cloud or self-hosted",
    by: "OnchainSuite",
    about:
      "PostHog holds your product events and person profiles. We read them rather than asking you to send the same events twice.",
    how: [
      "PostHog posts each event to us through a Webhook destination.",
      "Cloud and self-hosted both work.",
      "Events arrive live, so Loops can trigger on them.",
    ],
    configure:
      "In PostHog, add a Webhook destination that posts to the URL below with your secret key.",
  },
  {
    id: "mixpanel",
    domain: "mixpanel.com",
    name: "Mixpanel",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    gives: "Events from your project, posted to us as they happen",
    by: "OnchainSuite",
    about:
      "We don't read from Mixpanel: whatever sends your events there can post them to us too, and they arrive live.",
    configure:
      "Post events to the URL below from a Mixpanel pipeline or your own job, with your secret key.",
  },
  {
    id: "amplitude",
    domain: "amplitude.com",
    name: "Amplitude",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    aka: ["amp"],
    gives: "Events from your project, streamed to us as they happen",
  },
  {
    id: "rudderstack",
    domain: "rudderstack.com",
    name: "RudderStack",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    gives: "Warehouse-first CDP events, streamed",
  },
  {
    id: "sdk",
    name: "Our SDK",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    // Wallet kits with no user API are set up here, not as sources.
    aka: [
      "track",
      "javascript",
      "custom events",
      "Reown",
      "WalletConnect",
      "Web3Auth",
      "Magic",
    ],
    gives:
      "track() from your own app: custom events, no limits, needs an engineer",
    by: "OnchainSuite",
    about:
      "Our own SDK, for events no third party is recording. One function call, any properties you like, and no vendor between you and the data.",
    how: [
      "You call track() from your app with an event name and properties.",
      "Events arrive immediately and are available to Loops and segments.",
      "Identify calls link the event to a wallet or an email.",
    ],
    configure:
      "Install the package, call identify() when someone signs in, and track() wherever something happens worth acting on.",
  },
  {
    id: "ga4",
    domain: "analytics.google.com",
    name: "Google Analytics 4",
    kind: "product",
    status: "available",
    freshness: "scheduled",
    lane: "product",
    aka: ["GA4", "google analytics"],
    gives:
      "First-touch source, medium and campaign, and recent sessions, for every wallet your site records",
    by: "OnchainSuite",
    about:
      "Your Google Analytics 4 property, read with a service account. Matched on the wallet your site sends to GA4, never on email.",
    how: [
      "Your site sets the signed-in wallet as a GA4 user property, registered as a custom dimension.",
      "We read first-touch source, medium, campaign and session counts per wallet, every 6 hours.",
      "GA4 takes 24 to 48 hours to process a day, so the newest visits arrive late. Visitors with no wallet are not read.",
    ],
    configure:
      "Create a Google Cloud service account with a JSON key, enable the Google Analytics Data API, add the account as a Viewer on the property, then paste the property ID and key.",
  },
  {
    id: "formo",
    domain: "formo.so",
    name: "Formo",
    kind: "product",
    status: "available",
    freshness: "one-off",
    lane: "product",
    gives:
      "Wallet-level site analytics: where each wallet came from, and how often it visits",
    by: "OnchainSuite",
  },
  {
    id: "spindl",
    domain: "spindl.xyz",
    name: "Spindl",
    kind: "product",
    status: "available",
    freshness: "live",
    lane: "product",
    gives:
      "Referrals and the campaigns behind them: who referred each wallet, with which code and campaign",
    by: "OnchainSuite",
    about:
      "Spindl attribution, posted to us. Spindl has no API to read from, so its rows come from its data export or from your app.",
    how: [
      "Post rows with your secret key: the wallet, and its referrer, code, campaign or link.",
      "Each wallet gets its Spindl referrer and campaign, and each referrer is marked as one.",
      "A past export can be loaded once as history, which does not start Loops.",
    ],
    configure:
      "Ask Spindl for the daily data export, or post a row from your app when it sees a ?ref= code. Copy the URL and header below.",
  },
];
