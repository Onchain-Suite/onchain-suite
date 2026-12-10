import type { DataSource } from "../types/sources";

/**
 * The Wallet & identity lane of the catalog. Split out of ./sources.ts to keep
 * that file within budget; it is spread into SOURCES in place.
 *
 * Two kinds sit here. Vendors with an API that lists users (Privy, Fireblocks,
 * thirdweb, Para, Coinbase CDP, Clerk) sync on a schedule. Vendors with no
 * such API and no signup webhooks (Web3Auth, Reown, Magic) can only be heard
 * from when a wallet connects in the customer's app, through our SDK, so they
 * say "On connect" rather than claim a sync that cannot happen.
 */
export const IDENTITY_SOURCES: DataSource[] = [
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
    domain: "fireblocks.com",
    name: "Fireblocks",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    gives: "Wallet sessions with verified email and social handles",
    by: "Fireblocks",
    about:
      "Fireblocks (formerly Dynamic) handles wallet sessions and verifies emails and social handles alongside them. Connecting it means every wallet that has ever signed in arrives with whatever identity it carried.",
    how: [
      "We read your environment's users, wallets and verified contact details.",
      "New users arrive with the next sync, every 6 hours, or straight away when you run one.",
      "Verification status travels with the record, so you can segment on it.",
    ],
    configure:
      "Create a read-only API token in the Fireblocks (formerly Dynamic) dashboard under Developers, and paste it here.",
  },
  {
    id: "thirdweb",
    domain: "thirdweb.com",
    name: "thirdweb",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    gives: "In-app wallets, with the email, phone or social login behind each",
    by: "thirdweb",
    about:
      "thirdweb in-app wallets let people sign into your app with an email, a phone number, a social account or a passkey, and give each of them a wallet. Connecting it brings every one of those wallets in as a contact, with whatever sign-in it was made with.",
    how: [
      "We read your project's in-app wallet users. Each one arrives as a contact keyed on their wallet (the smart account, if your app uses one).",
      "Email, phone, and X, Telegram, Discord or Farcaster handles come along when the user signed in with them. A wallet with none of them still arrives.",
      "New users arrive with the next sync, every 6 hours, or straight away when you run one.",
    ],
    configure:
      "In the thirdweb dashboard, open your project's settings and copy its secret key. We only read the user list with it; nothing is written back to thirdweb. Ecosystem wallets are not read yet.",
  },
  {
    id: "para",
    domain: "getpara.com",
    name: "Para",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    aka: ["Capsule", "embedded wallets"],
    gives:
      "Embedded wallets, with the email, phone or social login behind each",
    by: "Para",
    about:
      "Para gives people an embedded wallet when they sign in with an email, a phone number or a social account. Connecting it brings each of those wallets in as a contact, with the login it was made with.",
    how: [
      "We read your Para project's users and the wallets linked to each.",
      "Email and phone come along when the user signed in with them. A wallet with neither still arrives.",
      "New users arrive with the next sync, every 6 hours, or straight away when you run one.",
    ],
    configure:
      "In the Para developer portal, copy your project's secret API key and pick the environment it belongs to. We only read users with it; nothing is written back to Para.",
  },
  {
    id: "cdp",
    domain: "coinbase.com",
    name: "Coinbase CDP",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    aka: ["Coinbase", "Coinbase Developer Platform", "embedded wallets"],
    gives: "Embedded wallets, with the email or phone each user signed in with",
    by: "Coinbase",
    about:
      "Coinbase Developer Platform embedded wallets let people sign into your app with an email or a phone number and give each of them a wallet. Connecting it brings every one of those wallets in as a contact.",
    how: [
      "We read your project's end users and the wallets linked to each.",
      "Email and phone come along when the user signed in with them.",
      "New users arrive with the next sync, every 6 hours, or straight away when you run one.",
    ],
    configure:
      "In the CDP Portal, create a secret API key and paste its ID and secret here. We only read your end users with it; nothing is written back to Coinbase.",
  },
  {
    id: "clerk",
    domain: "clerk.com",
    name: "Clerk",
    kind: "wallet-auth",
    status: "available",
    freshness: "scheduled",
    lane: "identity",
    gives: "Accounts and sessions for apps whose login is not wallet-first",
    by: "Clerk",
    about:
      "Clerk runs sign-in for apps whose login starts with an email or a social account. Connecting it brings your users in as contacts, with the Web3 wallet each one linked, if any.",
    how: [
      "We read your Clerk instance's users: each one's primary email and the first Web3 wallet they linked.",
      "A user with an email and no wallet still arrives. One with neither is skipped.",
      "New users arrive with the next sync, every 6 hours, or straight away when you run one.",
    ],
    configure:
      "In the Clerk dashboard, open API keys and copy the secret key (sk_live_…). We only read users with it; nothing is written back to Clerk.",
  },
  {
    id: "web3auth",
    domain: "web3auth.io",
    name: "Web3Auth",
    kind: "wallet-auth",
    status: "available",
    freshness: "on-connect",
    lane: "identity",
    gives: "Wallets from social logins, captured by our SDK when they connect",
    by: "OnchainSuite",
    about:
      "Web3Auth has no API that lists your users and sends no signup webhooks, so there is nothing for us to read. A wallet arrives when it connects in your app and your app hands its address to our SDK.",
    how: [
      "After someone signs in with Web3Auth, your app passes their address to our SDK.",
      "The wallet arrives as a contact straight away. Only the wallet comes through: the email or social login stays with Web3Auth.",
      "People who signed up before you add the SDK arrive the next time they connect.",
    ],
    configure:
      "Install @onchainsuite/sdk and call it after Web3Auth connects, as below. It needs the publishable key (pk_live_…) from Channels → Push.",
  },
  {
    id: "reown",
    domain: "reown.com",
    name: "Reown",
    kind: "wallet-auth",
    status: "available",
    freshness: "on-connect",
    lane: "identity",
    aka: ["WalletConnect", "AppKit"],
    gives: "Wallets that connect through WalletConnect, captured by our SDK",
    by: "OnchainSuite",
    about:
      "Reown has no API that lists your users, and its webhooks are not out yet, so there is nothing for us to read. A wallet arrives when it connects in your app and your app hands its address to our SDK.",
    how: [
      "When a wallet connects through AppKit, your app passes its address to our SDK.",
      "The wallet arrives as a contact straight away. Only the wallet comes through.",
      "Wallets that connected before you add the SDK arrive the next time they connect.",
    ],
    configure:
      "Install @onchainsuite/sdk and call it once AppKit reports a connected account, as below. It needs the publishable key (pk_live_…) from Channels → Push.",
  },
  {
    id: "magic",
    domain: "magic.link",
    name: "Magic",
    kind: "wallet-auth",
    status: "available",
    freshness: "on-connect",
    lane: "identity",
    gives: "Email-first wallets, captured by our SDK when they sign in",
    by: "OnchainSuite",
    about:
      "Magic has no API that lists your users and sends no signup webhooks, so there is nothing for us to read. A wallet arrives when someone signs in to your app and your app hands its address to our SDK.",
    how: [
      "After someone logs in with Magic, your app passes their address to our SDK.",
      "The wallet arrives as a contact straight away. Only the wallet comes through: the email stays with Magic.",
      "People who signed up before you add the SDK arrive the next time they log in.",
    ],
    configure:
      "Install @onchainsuite/sdk and call it after a Magic login, as below. It needs the publishable key (pk_live_…) from Channels → Push.",
  },
];
