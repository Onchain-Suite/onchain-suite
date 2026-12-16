/**
 * Each vendor's brand colour, by catalog id, for the logo tile in the connect
 * dialog's brand panel and nothing else (the one place hex values are
 * allowed: everything around the tile uses theme tokens). Taken from each
 * vendor's own brand page or logo file, 2026-12-15. A vendor not listed gets
 * the neutral muted tile, which is better than a guessed colour.
 */
export const BRAND_COLORS: Readonly<Record<string, string>> = {
  // Migrate
  mailchimp: "#FFE01B",
  klaviyo: "#232426",
  convertkit: "#FB6970",
  kit: "#FB6970",
  hubspot: "#FF7A59",
  salesforce: "#00A1E0",
  intercom: "#286EFA",
  attio: "#0F0F10",
  braze: "#300266",
  substack: "#FF6719",
  // Commerce and CRM
  shopify: "#95BF47",
  woocommerce: "#7F54B3",
  "zoho-crm": "#E42527",
  zoho: "#E42527",
  // Apps and lead capture
  slack: "#4A154B",
  canva: "#00C4CC",
  figma: "#0D0D0D",
  "google-lead-ads": "#4285F4",
  "meta-lead-ads": "#0866FF",
  calendly: "#006BFF",
  acuity: "#1B2737",
  wordpress: "#21759B",
  // Sources
  ga4: "#F9AB00",
  sheets: "#0F9D58",
  segment: "#52BD94",
  posthog: "#F54E00",
  mixpanel: "#7856FF",
  amplitude: "#1E61F0",
  clerk: "#6C47FF",
  zapier: "#FF4F00",
  make: "#6D00CC",
  n8n: "#EA4B71",
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** The tile colour for a catalog id, or null for the neutral tile. */
export function brandColorFor(id: string): string | null {
  const c = BRAND_COLORS[id];
  return c && HEX.test(c) ? c : null;
}
