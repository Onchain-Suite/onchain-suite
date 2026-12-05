import type { ReactNode } from "react";

import { Footer } from "@/website/components/landing/v2/shared/footer";
import { Nav } from "@/website/components/landing/v2/shared/nav";

export interface PageShellProps {
  children: ReactNode;
  /** Hide the nav CTA while the landing hero (with its own CTA) is in view. */
  navCtaWatchesHero?: boolean;
}

/** Shared page chrome for every marketing route (scope + nav + footer). */
export function PageShell({
  children,
  navCtaWatchesHero = false,
}: PageShellProps) {
  return (
    <div className="ocs2 flex min-h-screen flex-col">
      <Nav ctaWatchesHero={navCtaWatchesHero} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
