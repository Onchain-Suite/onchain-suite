import { faviconSrc, VENDOR_LOGOS } from "@/integrations/catalog";

/**
 * Brand logos for /support, keyed by the app's integration catalog id (so
 * `convertkit` is Kit), plus the two chain marks the hero uses.
 *
 * Two kinds of logo: a `mark` is the brand symbol on a transparent background,
 * drawn inside our own plate; a `tile` is the brand's own square app icon with
 * its colour filling the square, drawn full-bleed under the same rounded mask
 * as our monogram tiles.
 *
 * Sources, in order of preference: our files in /public; the company's own
 * Cloudinary uploads (in next.config images.remotePatterns and the CSP); the
 * app's own vendor logo map (VENDOR_LOGOS, hosts in the CSP img-src), drawn
 * unoptimized because those hosts are not image-optimizer origins. A catalog
 * id with no entry here falls back to its favicon by domain (faviconFor),
 * then to a monogram, never to an imitation of the mark.
 */
export interface BrandLogo {
  src: string;
  /** Intrinsic size of `src` (after any Cloudinary transform). */
  width: number;
  height: number;
  kind: "mark" | "tile";
  /** Served as is, not through the image optimizer (a vendor's own host). */
  unoptimized?: boolean;
}

const CLD = "https://res.cloudinary.com/dwnkqkx8q/image/upload";

const local = (src: string, kind: BrandLogo["kind"] = "mark"): BrandLogo => ({
  src,
  width: 48,
  height: 48,
  kind,
});

const cloudinary = (
  path: string,
  kind: BrandLogo["kind"],
  width = 128,
  height = 128
): BrandLogo => ({ src: `${CLD}/${path}`, width, height, kind });

/** The app's own logo file for a vendor whose favicon does not work. */
const vendor = (
  id: string,
  kind: BrandLogo["kind"],
  size: number
): BrandLogo | null => {
  const src = VENDOR_LOGOS[id];
  return src
    ? { src, width: size, height: size, kind, unoptimized: true }
    : null;
};

const REMOTE_LOGOS = {
  // Identified by eye on 12 Dec 2026: Icon_rxxkhu is Mailchimp's yellow tile,
  // Icon_rljkac is Canva's gradient tile.
  mailchimp: cloudinary(
    "w_128,h_128,c_fill/v1797072737/Icon_rxxkhu.png",
    "tile"
  ),
  canva: cloudinary("w_128,h_128,c_fill/v1797072737/Icon_rljkac.jpg", "tile"),
  // Kit's file is a wide blue banner: padded to a square with its own blue
  // (b_auto) so it reads as a tile like Mailchimp and Canva.
  convertkit: cloudinary(
    "w_128,h_128,c_pad,b_auto/v1797072493/kit-logo-soft-black-on-blue_e1ueiv.jpg",
    "tile"
  ),
  beehiiv: cloudinary(
    "w_128,h_128,c_fit/v1797074184/Beehiiv_Symbol_1_dxzlac.png",
    "mark"
  ),
  figma: cloudinary(
    "w_128,h_128,c_fit/v1797074163/Figma_Symbol_1_n8gvy4.png",
    "mark",
    85,
    128
  ),
};

const VENDOR_FILES = {
  substack: vendor("substack", "tile", 180),
  iterable: vendor("iterable", "mark", 32),
  dune: vendor("dune", "mark", 180),
};

const LOCAL_LOGOS = {
  hubspot: local("/site/integrations/hubspot.svg"),
  salesforce: local("/site/integrations/salesforce.svg"),
  intercom: local("/site/integrations/intercom.svg"),
  attio: local("/site/integrations/attio.svg"),
  slack: local("/site/integrations/slack.svg"),
  zapier: local("/site/integrations/zapier.svg"),
  segment: local("/site/integrations/segment.svg"),
  posthog: local("/site/integrations/posthog.svg"),
  mixpanel: local("/site/integrations/mixpanel.svg"),
  amplitude: local("/site/integrations/amplitude.svg"),
  sheets: local("/site/integrations/googlesheets.svg"),
  privy: local("/site/integrations/privy.png", "tile"),
  klaviyo: local("/site/compare/klaviyo.png"),
  braze: local("/site/compare/braze.svg"),
  customerio: local("/site/compare/customer-io.svg"),
  emailoctopus: local("/site/compare/emailoctopus.svg"),
  formo: local("/site/compare/formo.png"),
  ethereum: local("/site/integrations/ethereum.svg"),
  base: local("/site/integrations/base.svg"),
};

/** Every logo we have, by catalog id. */
export const LOGOS: Readonly<Record<string, BrandLogo>> = Object.fromEntries(
  Object.entries({ ...LOCAL_LOGOS, ...REMOTE_LOGOS, ...VENDOR_FILES }).filter(
    (e): e is [string, BrandLogo] => e[1] !== null
  )
);

/** The logo for a catalog id, or null (favicon or monogram instead). */
export const logoFor = (id: string): BrandLogo | null => LOGOS[id] ?? null;

/**
 * Favicon domains that differ from the catalog's own: DuckDuckGo answers
 * analytics.google.com with a placeholder, while google.com gives Google's
 * "G" (as the 2.7 demo shows GA4).
 */
const FAVICON_DOMAIN: Readonly<Record<string, string>> = {
  ga4: "google.com",
};

/**
 * The fallback when we hold no logo file: the vendor's favicon by domain,
 * through the same helper the app's cards use. Null for anything with no
 * domain (it gets a monogram).
 */
export const faviconFor = (
  id: string,
  domain?: string | null
): string | null => {
  const d = FAVICON_DOMAIN[id] ?? domain;
  return d ? faviconSrc(d) : null;
};

export interface OrbitLogo {
  name: string;
  /** Catalog id (or chain) in LOGOS, or with a favicon via faviconFor. */
  id: string;
}

/**
 * Outer ring of the hero art, half a step off vertical: the breadth of what
 * connects, chains and identity next to email, CRM and analytics, with tiles
 * and marks alternating so no two coloured squares sit side by side.
 */
export const ORBIT_OUTER: ReadonlyArray<OrbitLogo> = [
  { name: "HubSpot", id: "hubspot" },
  { name: "Ethereum", id: "ethereum" },
  { name: "Mailchimp", id: "mailchimp" },
  { name: "Google Analytics", id: "ga4" },
  { name: "Salesforce", id: "salesforce" },
  { name: "Privy", id: "privy" },
  { name: "Slack", id: "slack" },
  { name: "Substack", id: "substack" },
];

/** Inner ring: four logos, each between two outer spokes. */
export const ORBIT_INNER: ReadonlyArray<OrbitLogo> = [
  { name: "Base", id: "base" },
  { name: "Kit", id: "convertkit" },
  { name: "beehiiv", id: "beehiiv" },
  { name: "PostHog", id: "posthog" },
];

const orbitNames = [...ORBIT_OUTER, ...ORBIT_INNER].map((o) => o.name);

/** Text equivalent of the decorative hero animation. */
export const ORBIT_LABEL = `The OnchainSuite mark at the centre, linked to ${orbitNames
  .slice(0, -1)
  .join(", ")} and ${orbitNames.at(-1)}.`;
