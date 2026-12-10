import type {
  DataSource,
  Freshness,
  FreshnessMeta,
  Lane,
  SourceKindMeta,
} from "../types/sources";
import { IDENTITY_SOURCES } from "./identity-sources";
import { PRODUCT_SOURCES } from "./product-sources";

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
  "on-connect": {
    label: "On connect",
    can: "A wallet arrives when it connects in your app with our SDK installed. There is no user list to read, so only the wallet comes through.",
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
  ...IDENTITY_SOURCES,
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
  ...PRODUCT_SOURCES,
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
 * The two universal routes in. Every tool can POST to a URL and every app can
 * call a function; the connectors above are shortcuts past these. Listed last
 * because they need an engineer.
 */
export const FALLBACK_IDS = ["webhook-in", "sdk"] as const;
