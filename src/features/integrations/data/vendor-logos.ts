/**
 * The vendor's own icon file, by catalog id, for the few vendors whose domain
 * favicon does not work on our tiles. DuckDuckGo answers substack.com and
 * analytics.google.com with a generic placeholder (and a 404 status an <img>
 * cannot see), google.com is the Google "G" rather than Sheets, and Dune's and
 * Iterable's favicons are white marks that vanish on a light tile. Each host
 * here is allowlisted in the app CSP's img-src (next.config.ts). Checked
 * 2026-12-09.
 */
export const VENDOR_LOGOS: Readonly<Record<string, string>> = {
  // Our own copy wins over the favicon: same origin, no third-party request.
  shopify: "/site/integrations/shopify.svg",
  substack: "https://substackcdn.com/icons/substack/apple-touch-icon.png",
  iterable:
    "https://iterable.com/wp-content/themes/iterable/assets/images/favicon/light/favicon-32x32.png",
  dune: "https://dune.com/assets/apple-touch-icon.png",
  ga4: "https://www.gstatic.com/images/branding/product/2x/analytics_48dp.png",
  sheets:
    "https://www.gstatic.com/images/branding/product/2x/sheets_2020q4_48dp.png",
};
