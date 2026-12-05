/**
 * www robots.txt, built as plain text because Next's MetadataRoute.Robots
 * cannot emit a Content-Signal line (TE-15).
 *
 * Only the API and admin are blocked. The authenticated app and account flows
 * (/dashboard, /automations, /auth/…, /f/…) are deliberately NOT disallowed: they
 * send an `X-Robots-Tag: noindex, nofollow` header (next.config.ts headers()), and
 * Google can only read that header on a page it is allowed to crawl. Blocking them
 * here as well kept them listed in Search Console instead of dropping them.
 */
export const ROBOTS_DISALLOW = ["/api/", "/admin/"] as const;

/**
 * Content Signals (contentsignals.org): search and AI answers may use the site.
 * ai-train is left unstated until Olusegun decides yes or no (TE-15); an absent
 * signal expresses no preference. The docs robots.txt (Mintlify) says
 * ai-train=yes, search=yes, ai-input=yes.
 */
export const CONTENT_SIGNAL = "search=yes, ai-input=yes";

export function buildRobotsTxt(baseUrl: string): string {
  return [
    "User-Agent: *",
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "Allow: /",
    ...ROBOTS_DISALLOW.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ].join("\n");
}
