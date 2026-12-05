import { DOCS_URL } from "@/website/constants/landing-links";

export interface FooterLinkDef {
  label: string;
  href: string;
  /** Renders in the accent colour, like the demo's "All tools" / "All comparisons". */
  accent?: boolean;
}
export interface FooterColumn {
  h: string;
  /** Compare renders its links in a 2-column sub-grid, matching the demo. */
  twoCol?: boolean;
  links: FooterLinkDef[];
}

const l = (label: string, href: string, accent?: boolean): FooterLinkDef => ({
  label,
  href,
  accent,
});

export const FOOTER: FooterColumn[] = [
  {
    h: "Platform",
    links: [
      l("Segments", "/intelligence"),
      l("Campaigns", "/campaigns"),
      l("Automations", "/automations"),
      l("Onchain analytics", "/intelligence"),
      l("Identity resolution", DOCS_URL),
      l("Deliverability", DOCS_URL),
    ],
  },
  {
    h: "Developers",
    links: [
      l("Documentation", DOCS_URL),
      l("API reference", DOCS_URL),
      l("Webhooks", DOCS_URL),
      l("SDKs", DOCS_URL),
      // Changelog & Status hidden until they have real destinations - no
      // changelog feed or status page exists yet. Restore with their URLs.
      // l("Changelog", "/changelog"),
      // l("Status", "https://status.onchainsuite.com"),
    ],
  },
  {
    h: "Free tools",
    links: [
      l("Cost per acquisition", "/tools/cost-per-acquisition"),
      l("Dormant wallet reactivation", "/tools/dormant-wallet-reactivation"),
      l("Wallet reachability score", "/tools/wallet-reachability-score"),
      l("Wallet churn rate", "/tools/wallet-churn-rate"),
      l("All tools", "/tools", true),
    ],
  },
  {
    h: "Compare",
    twoCol: true,
    links: [
      l("vs Customer.io", "/compare/customer-io"),
      l("vs Braze", "/compare/braze"),
      l("vs Dotdigital", "/compare/dotdigital"),
      l("vs EmailOctopus", "/compare/emailoctopus"),
      l("vs SendGrid", "/compare/sendgrid"),
      l("vs Brevo", "/compare/brevo"),
      l("vs Formo", "/compare/formo"),
      l("vs Addressable", "/compare/addressable"),
      l("vs Galxe", "/compare/galxe"),
      l("All comparisons", "/compare", true),
    ],
  },
];

export const LEGAL_LINKS: [string, string][] = [
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["DPA", "/dpa"],
  ["Security", "/security"],
  ["Subprocessors", "/subprocessors"],
];
