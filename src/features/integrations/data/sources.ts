import type {
  DataSource,
  Freshness,
  FreshnessMeta,
  Lane,
  SourceKindMeta,
} from "../types/sources";

/**
 * The connector catalog (v2.7), ported verbatim from the reference. Static data:
 * no runtime behaviour, safe to import anywhere. Helpers live in
 * ../utils/sources.ts; the "request a source" store in
 * ../hooks/use-requested-sources.ts.
 */

export const FRESHNESS: Record<Freshness, FreshnessMeta> = {
  live: {
    label: "Live",
    can: "Events arrive as they happen. Loops trigger in real time.",
  },
  scheduled: {
    label: "Scheduled",
    can: "Syncs on a schedule. Good for segments and analysis; a Loop built on it fires a sync behind.",
  },
  "one-off": {
    label: "One-off",
    can: "A single import. Nothing arrives after it unless you import again.",
  },
};

export const LANE_LABEL: Record<Lane, string> = {
  identity: "Identity",
  product: "Product lane",
  chain: "On-chain lane",
  list: "Contacts",
};

export const SOURCE_KINDS: SourceKindMeta[] = [
  {
    id: "wallet-auth",
    label: "Wallet & identity",
    icon: "fingerprint",
    desc: "Where the wallet↔email link comes from. Connect the provider your dApp already signs people in with and the links arrive already consented.",
  },
  {
    id: "chain",
    label: "On-chain",
    icon: "network",
    desc: "Contracts we index for holders and activity. These are the behavioural triggers everything else is built on.",
  },
  {
    id: "file",
    label: "Files & sheets",
    icon: "clipboard-list",
    desc: "One-off and recurring imports for lists you already hold elsewhere.",
  },
  {
    id: "product",
    label: "Product analytics",
    icon: "square-mouse-pointer",
    desc: "Where the product lane comes from. These tools already record what people do in your app. Connecting one is reading work you have already done, not new instrumentation.",
  },
  {
    id: "pipe",
    label: "Pipes",
    icon: "arrow-left-right",
    desc: "Continuous feeds from tools that already know your users.",
  },
];

export const SOURCES: DataSource[] = [
  {
    id: "privy",
    domain: "privy.io",
    name: "Privy",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    gives: "Email and social logins already linked to embedded wallets",
    by: "Privy",
    about:
      "Privy signs people into your dApp with an email, a social account or a wallet, and keeps the link between them. That link is the join key this product is built on. Without it, product events and on-chain events are two datasets about the same person with no way to become one record.",
    how: [
      "We read your Privy app's users and the wallets linked to each.",
      "Linked emails arrive with the consent Privy already captured, so nothing has to be re-collected.",
      "New sign-ins arrive with the next sync, every 6 hours, or straight away when you run one.",
    ],
    configure:
      "In Privy's dashboard, create a read-only API key for your app and paste it here. Nothing is written back to Privy.",
  },
  {
    id: "dynamic",
    domain: "dynamic.xyz",
    name: "Dynamic",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    gives: "Wallet sessions with verified email and social handles",
    by: "Dynamic",
    about:
      "Dynamic handles wallet sessions and verifies emails and social handles alongside them. Connecting it means every wallet that has ever signed in arrives with whatever identity it carried.",
    how: [
      "We read your environment's users, wallets and verified contact details.",
      "New users arrive with the next sync, every 6 hours, or straight away when you run one.",
      "Verification status travels with the record, so you can segment on it.",
    ],
    configure:
      "Create a read-only API token in Dynamic's dashboard under Developers, and paste it here.",
  },
  {
    id: "web3auth",
    domain: "web3auth.io",
    name: "Web3Auth",
    kind: "wallet-auth",
    status: "available",
    freshness: "live",
    lane: "identity",
    gives: "Social login → wallet mapping, with the proof intact",
    about:
      "We check the key you paste and keep it, but we don't read users from Web3Auth yet. Until we do, wallets arrive when your app sends them with our SDK or the /identify API.",
  },
  {
    id: "reown",
    domain: "reown.com",
    name: "Reown",
    kind: "wallet-auth",
    status: "available",
    freshness: "live",
    lane: "identity",
    aka: ["WalletConnect"],
    gives: "Connected sessions across every wallet that speaks WalletConnect",
    about:
      "We check the key you paste and keep it, but we don't read users from Reown yet. Until we do, wallets arrive when your app sends them with our SDK or the /identify API.",
  },
  {
    id: "magic",
    domain: "magic.link",
    name: "Magic",
    kind: "wallet-auth",
    status: "soon",
    freshness: "live",
    lane: "identity",
    gives: "Email-first wallets for people who never held a seed phrase",
    about:
      "We check the key you paste and keep it, but we don't read users from Magic yet. Until we do, wallets arrive when your app sends them with our SDK or the /identify API.",
  },
  {
    id: "thirdweb",
    domain: "thirdweb.com",
    name: "thirdweb",
    kind: "wallet-auth",
    status: "soon",
    freshness: "live",
    lane: "identity",
    gives: "In-app wallets plus the contracts they were minted from",
    about:
      "We check the key you paste and keep it, but we don't read users from thirdweb yet. Until we do, wallets arrive when your app sends them with our SDK or the /identify API.",
  },
  {
    id: "clerk",
    domain: "clerk.com",
    name: "Clerk",
    kind: "wallet-auth",
    status: "soon",
    freshness: "scheduled",
    lane: "identity",
    gives: "Accounts and sessions for apps whose login is not wallet-first",
  },
  {
    id: "contracts",
    name: "Your contracts",
    kind: "chain",
    status: "connected",
    freshness: "live",
    lane: "chain",
    aka: ["smart contract", "ABI", "etherscan"],
    gives: "Holders, transfers, stakes and every trigger Loops fire on",
    by: "OnchainSuite",
    about:
      "The contracts you index are where every behavioural trigger comes from. A contract we do not index is a wallet we cannot segment, score or message about.",
    how: [
      "Paste an address, a deployer wallet, an explorer link or your website.",
      "We fetch the ABI, read the holder list, and index the events you tick.",
      "Holders and activity are available within minutes of indexing.",
    ],
    configure: "Nothing to configure at your end. We read public chain data.",
  },
  {
    id: "dune",
    domain: "dune.com",
    name: "Dune",
    kind: "chain",
    status: "soon",
    freshness: "one-off",
    lane: "chain",
    gives: "Query results imported as an audience: bring your own SQL",
  },
  {
    id: "rpc",
    name: "Your RPC endpoint",
    kind: "chain",
    status: "available",
    freshness: "scheduled",
    lane: "chain",
    aka: ["node", "json-rpc", "evm"],
    gives: "Your contract's events read from your own node, on any EVM chain",
    by: "OnchainSuite",
  },
  {
    id: "subgraph",
    name: "Subgraph",
    kind: "chain",
    status: "available",
    freshness: "one-off",
    lane: "chain",
    aka: ["the graph", "graphql"],
    gives:
      "Entities you already model, imported as events: swaps, deposits, borrows",
    by: "OnchainSuite",
  },
  {
    id: "indexer",
    name: "Indexer streams",
    kind: "chain",
    status: "available",
    freshness: "live",
    lane: "chain",
    aka: ["Alchemy", "QuickNode", "Goldsky", "Moralis"],
    gives:
      "Events your Alchemy, QuickNode, Goldsky or Moralis stream already produces, pushed to us live",
    by: "OnchainSuite",
  },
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
    aka: ["track", "javascript", "custom events"],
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
      "Traffic source, first-touch campaign and website sessions for everyone who signs in",
    by: "OnchainSuite",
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
    freshness: "scheduled",
    lane: "product",
    gives:
      "Referrals and the campaigns behind them: who referred whom, and how many each person brought",
    by: "OnchainSuite",
  },
  {
    id: "csv",
    name: "CSV upload",
    kind: "file",
    status: "available",
    freshness: "one-off",
    lane: "list",
    aka: ["spreadsheet", "excel"],
    gives: "A one-off list, imported into a destination you choose",
    by: "OnchainSuite",
    about:
      "A spreadsheet you already hold. Imported once, into a destination you choose.",
    how: [
      "Upload a file with a wallet or email column.",
      "You map the columns and pick the list it lands in.",
      "Nothing arrives after the import unless you import again.",
    ],
    configure: "Any .csv or .tsv with a header row.",
  },
  {
    id: "sheets",
    domain: "google.com",
    name: "Google Sheets",
    kind: "file",
    status: "available",
    freshness: "one-off",
    lane: "list",
    gives:
      "A sheet imported whenever you run it, for lists a team maintains by hand",
  },
  {
    id: "zapier",
    domain: "zapier.com",
    name: "Zapier",
    kind: "pipe",
    status: "available",
    freshness: "live",
    lane: "product",
    gives: "Everything else: 6,000 apps, no engineering",
  },
  {
    id: "make",
    domain: "make.com",
    name: "Make",
    kind: "pipe",
    status: "available",
    freshness: "live",
    lane: "product",
    aka: ["integromat"],
    gives:
      "Visual scenarios that start on a change here, or change things here",
    by: "OnchainSuite",
  },
  {
    id: "n8n",
    domain: "n8n.io",
    name: "n8n",
    kind: "pipe",
    status: "available",
    freshness: "live",
    lane: "product",
    gives:
      "Workflows, cloud or self-hosted, on changes here or acting on contacts",
    by: "OnchainSuite",
  },
  {
    id: "webhook-in",
    name: "Inbound webhook",
    kind: "pipe",
    status: "available",
    freshness: "live",
    lane: "product",
    aka: ["http", "post", "api"],
    gives: "Post events straight from your backend",
    by: "OnchainSuite",
    about:
      "Every tool in the world can POST to a URL. This is the route that exists for the ones we have never heard of.",
    how: [
      "You post JSON to a URL we give you.",
      "Events validate against the same rules as the SDK.",
      "Anything that can send an HTTP request can send events.",
    ],
    configure:
      "Post JSON to the URL below with your secret key as a Bearer token.",
  },
];

/**
 * Setup instructions live at versioned URLs, not pasted into the UI. They change
 * whenever a third-party API does (Apple's APNs, the X developer portal), and
 * this way fixing them does not mean shipping the app.
 */
export const SETUP_DOC_BASE = "onchainsuite.xyz/setup";

/**
 * The two universal routes in. Every tool can POST to a URL and every app can
 * call a function; the connectors above are shortcuts past these. Listed last
 * because they need an engineer.
 */
export const FALLBACK_IDS = ["webhook-in", "sdk"] as const;
