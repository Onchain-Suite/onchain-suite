/**
 * Slugs with a dedicated calculator page (cost-per-acquisition has its own
 * route). Lives outside page.tsx because a Next page may only export route
 * fields (default, generateMetadata, generateStaticParams, ...); the sitemap
 * reads this list too, so each tool page is discoverable, not just prerendered.
 */
export const TOOL_SLUGS = [
  "churn-calculator",
  "ltv-calculator",
  "wallet-churn-rate",
  "wallet-reachability-score",
  "dormant-wallet-reactivation",
] as const;

export type ToolSlug = (typeof TOOL_SLUGS)[number];

export const isToolSlug = (slug: string): slug is ToolSlug =>
  (TOOL_SLUGS as readonly string[]).includes(slug);
