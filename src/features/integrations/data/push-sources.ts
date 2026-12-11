/*
 * Sources that push to us: the tool sends events to an ingest URL with the
 * workspace's sk_ key as a Bearer token. Nothing is saved on our side, so
 * there is no credential form, only the URL and where to paste it; a source
 * reads as connected once a live request has arrived
 * (push-sources.service.ts). Paths mirror the backend's ingest controllers (staging,
 * 2026-12-09: src/events/sources/*, src/automations/indexer/indexer-ingest;
 * Spindl 2026-12-10: src/modules/integrations/spindl).
 * A sk_test_ key is accepted and dry-runs.
 * Indexer streams also have per-workspace URLs with the secret in the path
 * (indexer-streams.service.ts); this entry is their header-route fallback.
 */

export interface PushIngest {
  /** Path under the API base, e.g. `/integrations/segment/events`. */
  path: string;
  /** Where, in the other tool, the URL and key go. */
  where: string;
  /** A body to copy, when the shape is ours rather than the other tool's. */
  example?: string;
  /** One line about the body: what it needs, or that the tool's own format
   *  is read as-is. */
  bodyNote?: string;
}

/*
 * The generic matcher (Zapier, Make, n8n, the inbound webhook) reads the
 * event name from `event`, `event_type`, `name` or `type`, and needs one
 * identity: `userId`, `email` or `wallet` (and their usual aliases), at the
 * top level or under `properties`. Anything else is kept as properties.
 */
const GENERIC_EXAMPLE = `{
  "event": "deposit_made",
  "wallet": "0x1111111111111111111111111111111111111111",
  "email": "ada@example.com",
  "userId": "user_123",
  "properties": {
    "amount": 250,
    "asset": "USDC"
  }
}`;

const GENERIC_NOTE =
  'An event name and at least one of wallet, email or userId are required; anything else goes in properties. Send several at once as { "events": [ ... ] }. A sk_test_ key checks the request without storing anything.';

const nativeNote = (tool: string) =>
  `${tool} sends its own event format, which is read as-is, so there is no body to write.`;

const SPINDL_EXAMPLE = `{
  "attributions": [
    {
      "address": "0x1111111111111111111111111111111111111111",
      "referrerAddress": "0x2222222222222222222222222222222222222222",
      "referralCode": "kunal",
      "campaign": "Summer swap",
      "source": "x",
      "medium": "social",
      "link": "https://spindl.link/abcd",
      "attributedAt": "2026-12-01T10:00:00Z"
    }
  ]
}`;

export const PUSH_INGEST: Record<string, PushIngest> = {
  segment: {
    path: "/integrations/segment/events",
    where:
      "In Segment, add a Webhook destination, set its URL to this address and add the Authorization header below.",
    bodyNote: nativeNote("Segment"),
  },
  rudderstack: {
    path: "/integrations/rudderstack/events",
    where:
      "In RudderStack, add a Webhook destination with this URL and the Authorization header below.",
    bodyNote: nativeNote("RudderStack"),
  },
  posthog: {
    path: "/integrations/posthog/events",
    where:
      "In PostHog, add a Webhook destination (Data pipelines) that posts to this URL with the Authorization header below.",
    bodyNote: nativeNote("PostHog"),
  },
  mixpanel: {
    path: "/integrations/mixpanel/events",
    where:
      "Post events here from a Mixpanel pipeline or any job that reads your project, with the Authorization header below.",
  },
  amplitude: {
    path: "/integrations/amplitude/events",
    where:
      "Point an Amplitude event streaming webhook at this URL with the Authorization header below.",
    bodyNote: nativeNote("Amplitude"),
  },
  zapier: {
    path: "/integrations/zapier/events",
    where:
      "In a Zap, add a Webhooks by Zapier POST action to this URL with the Authorization header below.",
    example: GENERIC_EXAMPLE,
    bodyNote: GENERIC_NOTE,
  },
  make: {
    path: "/integrations/make/events",
    where:
      "In a Make scenario, add an HTTP module that POSTs JSON to this URL with the Authorization header below.",
    example: GENERIC_EXAMPLE,
    bodyNote: GENERIC_NOTE,
  },
  n8n: {
    path: "/integrations/n8n/events",
    where:
      "In an n8n workflow, add an HTTP Request node that POSTs JSON to this URL with the Authorization header below.",
    example: GENERIC_EXAMPLE,
    bodyNote: GENERIC_NOTE,
  },
  "webhook-in": {
    path: "/integrations/webhook/events",
    where:
      "POST JSON to this URL from your backend, with the Authorization header below.",
    example: GENERIC_EXAMPLE,
    bodyNote: GENERIC_NOTE,
  },
  spindl: {
    path: "/integrations/spindl/attributions",
    where:
      'Spindl has no API we can read, so post its attribution rows here: from Spindl\'s daily data export, or from your app when it sees a ?ref= code. Only address is required. Up to 100 rows a request, or 1,000 with "history": true for a past export (stored without starting Loops).',
    example: SPINDL_EXAMPLE,
  },
  indexer: {
    path: "/integrations/indexer/{provider}/events",
    where:
      "Point your stream's webhook at this URL, with {provider} as alchemy, quicknode, goldsky or moralis, and the Authorization header below.",
  },
};

export const pushIngestFor = (sourceId: string): PushIngest | null =>
  PUSH_INGEST[sourceId] ?? null;
