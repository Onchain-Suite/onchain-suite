/**
 * Copy and catalogues for /support. Every address here is one the site already
 * publishes (site-bundle.jsx COMPANY, the app's error page), and every answer
 * matches what /privacy, /security and the app's disconnect dialog say. Do not
 * add a response time, phone number, chat or status page: none exist.
 */

export const SUPPORT_EMAIL = "support@onchainsuite.com";
export const SECURITY_EMAIL = "security@onchainsuite.com";
export const LEGAL_EMAIL = "legal@onchainsuite.com";
export const PRIVACY_EMAIL = "privacy@onchainsuite.com";
export const DOCS_HOME = "https://docs.onchainsuite.com";

export const mailto = (address: string) => `mailto:${address}`;

export const SUPPORT_HERO = {
  kicker: "Support",
  title: "We're here to help",
  sub: "Questions about your workspace, an integration or your account? Write to us and we'll get back to you.",
  primary: { label: "Email support", href: mailto(SUPPORT_EMAIL) },
  secondary: { label: "Read the docs", href: DOCS_HOME },
  /** Text equivalent of the decorative hero animation. */
  artLabel:
    "The OnchainSuite mark at the centre, linked to HubSpot, Slack, Salesforce, Mailchimp, Intercom, Klaviyo, Attio, Zapier, Kit, Canva, beehiiv and Figma.",
} as const;

export interface HelpLink {
  label: string;
  href: string;
}

export interface HelpChannel {
  id: "email" | "docs" | "security" | "legal";
  kicker: string;
  title: string;
  body: string;
  links: ReadonlyArray<HelpLink>;
}

export const HELP_CHANNELS: ReadonlyArray<HelpChannel> = [
  {
    id: "email",
    kicker: "Email",
    title: "Email support",
    body: "For anything about your workspace, billing, imports or an integration. Tell us your workspace name so we can find it fast.",
    links: [{ label: SUPPORT_EMAIL, href: mailto(SUPPORT_EMAIL) }],
  },
  {
    id: "docs",
    kicker: "Docs",
    title: "Documentation",
    body: "Guides for setting up your audience, campaigns, Loops, the SDK, the API and webhooks.",
    links: [{ label: "docs.onchainsuite.com", href: DOCS_HOME }],
  },
  {
    id: "security",
    kicker: "Security",
    title: "Security issues",
    body: "Found a vulnerability or think your account was accessed by someone else? Write to us directly.",
    links: [
      { label: SECURITY_EMAIL, href: mailto(SECURITY_EMAIL) },
      { label: "Staying safe", href: "/security" },
    ],
  },
  {
    id: "legal",
    kicker: "Legal",
    title: "Legal and privacy",
    body: "Contracts and terms go to legal. Privacy and data requests go to privacy.",
    links: [
      { label: LEGAL_EMAIL, href: mailto(LEGAL_EMAIL) },
      { label: PRIVACY_EMAIL, href: mailto(PRIVACY_EMAIL) },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
];

export interface ConnectingStep {
  title: string;
  body: string;
}

export const CONNECTING_STEPS: ReadonlyArray<ConnectingStep> = [
  {
    title: "Connect from Integrations",
    body: "In OnchainSuite, open Integrations, pick the app and follow the steps to connect it. The tiles below take you straight there.",
  },
  {
    title: "Disconnect any time",
    body: "You can disconnect an app from the same place, whenever you like.",
  },
  {
    title: "Disconnecting ends our access",
    body: "We delete the credential we stored for that app, so nothing new comes in or goes out through it until you connect again.",
  },
];

export interface SupportFaq {
  q: string;
  /** Plain-text answer, optionally followed by links. */
  a: string;
  links?: ReadonlyArray<HelpLink>;
}

export const SUPPORT_FAQ: ReadonlyArray<SupportFaq> = [
  {
    q: "How do I disconnect an integration?",
    a: "Open Integrations in OnchainSuite, choose the app and select Disconnect. We delete the credential we stored for it. Contacts it already brought in stay in your audience.",
  },
  {
    q: "Where does data from an integration go?",
    a: "Contacts an integration brings in go into your workspace's audience in OnchainSuite, next to the contacts you already have.",
  },
  {
    q: "How do I report a security issue?",
    a: "Email our security address below with what you found and how to reproduce it. If you got a message claiming to be from us, Staying safe lists what we will never ask you for.",
    links: [
      { label: SECURITY_EMAIL, href: mailto(SECURITY_EMAIL) },
      { label: "Staying safe", href: "/security" },
    ],
  },
  {
    q: "How do I ask for my data to be deleted?",
    a: "Email our privacy address below. If your data reached us through one of our customers, send the request to that company, as our Privacy Policy explains.",
    links: [
      { label: PRIVACY_EMAIL, href: mailto(PRIVACY_EMAIL) },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
  {
    q: "Where can I learn how a feature works?",
    a: "The documentation covers setup, every part of the product, the SDK, the API and webhooks. If it does not answer your question, email support.",
    links: [
      { label: "docs.onchainsuite.com", href: DOCS_HOME },
      { label: SUPPORT_EMAIL, href: mailto(SUPPORT_EMAIL) },
    ],
  },
];
