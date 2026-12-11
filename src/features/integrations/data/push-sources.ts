/*
 * Sources that push to us: the tool sends events to an ingest URL with the
 * workspace's sk_ key as a Bearer token. Nothing is saved on our side, so
 * there is no credential form and no "connected" state, only the URL and
 * where to paste it. Paths mirror the backend's ingest controllers (staging,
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
}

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
  },
  rudderstack: {
    path: "/integrations/rudderstack/events",
    where:
      "In RudderStack, add a Webhook destination with this URL and the Authorization header below.",
  },
  posthog: {
    path: "/integrations/posthog/events",
    where:
      "In PostHog, add a Webhook destination (Data pipelines) that posts to this URL with the Authorization header below.",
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
  },
  zapier: {
    path: "/integrations/zapier/events",
    where:
      "In a Zap, add a Webhooks by Zapier POST action to this URL with the Authorization header below.",
  },
  make: {
    path: "/integrations/make/events",
    where:
      "In a Make scenario, add an HTTP module that POSTs JSON to this URL with the Authorization header below.",
  },
  n8n: {
    path: "/integrations/n8n/events",
    where:
      "In an n8n workflow, add an HTTP Request node that POSTs JSON to this URL with the Authorization header below.",
  },
  "webhook-in": {
    path: "/integrations/webhook/events",
    where:
      "POST JSON to this URL from your backend, with the Authorization header below.",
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
