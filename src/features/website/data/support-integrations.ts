import type { IntegrationTab } from "@/website/utils/support-links";

/**
 * Brand logos and integration tiles for /support.
 *
 * Two kinds of logo: a `mark` is the brand symbol on a transparent background
 * (our files in /public, plus beehiiv and Figma), drawn inside our own plate;
 * a `tile` is the brand's own square app icon with its colour filling the
 * square (Mailchimp, Kit, Canva), drawn full-bleed with the same rounded mask
 * as our monogram tiles. The Cloudinary files are the company's own uploads
 * (res.cloudinary.com is in next.config images.remotePatterns and the CSP);
 * each URL carries a resize so the source is never larger than we need.
 */
export interface BrandLogo {
  src: string;
  /** Intrinsic size of `src` (after any Cloudinary transform). */
  width: number;
  height: number;
  kind: "mark" | "tile";
}

const CLD = "https://res.cloudinary.com/dwnkqkx8q/image/upload";

const local = (src: string): BrandLogo => ({
  src,
  width: 48,
  height: 48,
  kind: "mark",
});

export const LOGOS = {
  hubspot: local("/site/integrations/hubspot.svg"),
  salesforce: local("/site/integrations/salesforce.svg"),
  intercom: local("/site/integrations/intercom.svg"),
  attio: local("/site/integrations/attio.svg"),
  slack: local("/site/integrations/slack.svg"),
  segment: local("/site/integrations/segment.svg"),
  zapier: local("/site/integrations/zapier.svg"),
  klaviyo: local("/site/compare/klaviyo.png"),
  // Identified by eye on 12 Dec 2026: Icon_rxxkhu is Mailchimp's yellow tile,
  // Icon_rljkac is Canva's gradient tile.
  mailchimp: {
    src: `${CLD}/w_128,h_128,c_fill/v1797072737/Icon_rxxkhu.png`,
    width: 128,
    height: 128,
    kind: "tile",
  },
  canva: {
    src: `${CLD}/w_128,h_128,c_fill/v1797072737/Icon_rljkac.jpg`,
    width: 128,
    height: 128,
    kind: "tile",
  },
  // Kit's file is a wide blue banner: padded to a square with its own blue
  // (b_auto) so it reads as a tile like Mailchimp and Canva.
  kit: {
    src: `${CLD}/w_128,h_128,c_pad,b_auto/v1797072493/kit-logo-soft-black-on-blue_e1ueiv.jpg`,
    width: 128,
    height: 128,
    kind: "tile",
  },
  beehiiv: {
    src: `${CLD}/w_128,h_128,c_fit/v1797074184/Beehiiv_Symbol_1_dxzlac.png`,
    width: 128,
    height: 128,
    kind: "mark",
  },
  figma: {
    src: `${CLD}/w_128,h_128,c_fit/v1797074163/Figma_Symbol_1_n8gvy4.png`,
    width: 85,
    height: 128,
    kind: "mark",
  },
} as const satisfies Record<string, BrandLogo>;

export interface SupportIntegration {
  /** The id the app's Integrations page opens with `connect=`. */
  id: string;
  name: string;
  tab: IntegrationTab;
  /** Null when we have no logo yet: the tile shows a monogram instead. */
  logo: BrandLogo | null;
}

/**
 * Integrations people reach /support from, in the order the app directories
 * list them. Google Lead Ads has no logo file yet, so it shows a monogram
 * rather than an imitation of the mark.
 */
export const SUPPORT_INTEGRATIONS: ReadonlyArray<SupportIntegration> = [
  { id: "hubspot", name: "HubSpot", tab: "migrate", logo: LOGOS.hubspot },
  {
    id: "salesforce",
    name: "Salesforce",
    tab: "migrate",
    logo: LOGOS.salesforce,
  },
  { id: "intercom", name: "Intercom", tab: "migrate", logo: LOGOS.intercom },
  { id: "mailchimp", name: "Mailchimp", tab: "migrate", logo: LOGOS.mailchimp },
  { id: "klaviyo", name: "Klaviyo", tab: "migrate", logo: LOGOS.klaviyo },
  { id: "kit", name: "Kit", tab: "migrate", logo: LOGOS.kit },
  { id: "attio", name: "Attio", tab: "migrate", logo: LOGOS.attio },
  { id: "beehiiv", name: "beehiiv", tab: "migrate", logo: LOGOS.beehiiv },
  { id: "slack", name: "Slack", tab: "apps", logo: LOGOS.slack },
  { id: "canva", name: "Canva", tab: "apps", logo: LOGOS.canva },
  { id: "figma", name: "Figma", tab: "apps", logo: LOGOS.figma },
  { id: "google-lead-ads", name: "Google Lead Ads", tab: "apps", logo: null },
];

export interface OrbitLogo {
  name: string;
  logo: BrandLogo;
}

/** Outer ring of the hero art: eight logos, half a step off vertical. */
export const ORBIT_OUTER: ReadonlyArray<OrbitLogo> = [
  { name: "HubSpot", logo: LOGOS.hubspot },
  { name: "Slack", logo: LOGOS.slack },
  { name: "Salesforce", logo: LOGOS.salesforce },
  { name: "Mailchimp", logo: LOGOS.mailchimp },
  { name: "Intercom", logo: LOGOS.intercom },
  { name: "Klaviyo", logo: LOGOS.klaviyo },
  { name: "Attio", logo: LOGOS.attio },
  { name: "Zapier", logo: LOGOS.zapier },
];

/** Inner ring: four logos, each between two outer spokes. */
export const ORBIT_INNER: ReadonlyArray<OrbitLogo> = [
  { name: "Kit", logo: LOGOS.kit },
  { name: "Canva", logo: LOGOS.canva },
  { name: "beehiiv", logo: LOGOS.beehiiv },
  { name: "Figma", logo: LOGOS.figma },
];
