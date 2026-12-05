import { SITE_CONFIG } from "@/features/website/onchain-suite/config/site";
import { buildRobotsTxt } from "@/features/website/onchain-suite/utils/robots-txt";

// Replaces app/robots.ts: MetadataRoute.Robots cannot emit the Content-Signal
// line (TE-15). Same canonical host as the sitemap and canonical tags.
export const dynamic = "force-static";

export function GET() {
  return new Response(buildRobotsTxt(SITE_CONFIG.url), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
