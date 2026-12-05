import "./playbook-styles";
import { Annotator } from "@/features/website/onchain-suite/components/retention-playbook/annotator";
import { ChapterShell } from "@/features/website/onchain-suite/components/retention-playbook/chapter-shell";
import { InitialHashScroll } from "@/features/website/onchain-suite/components/retention-playbook/initial-hash-scroll";
import { LegacyHashRedirect } from "@/features/website/onchain-suite/components/retention-playbook/legacy-hash-redirect";
import { handFont } from "@/features/website/onchain-suite/components/retention-playbook/playbook-fonts";
import { PlaybookHeader } from "@/features/website/onchain-suite/components/retention-playbook/playbook-header";
import { ReadingProgress } from "@/features/website/onchain-suite/components/retention-playbook/reading-progress";
import { PlaybookHero } from "@/features/website/onchain-suite/components/retention-playbook/sections/playbook-hero";
import { StrategyTiles } from "@/features/website/onchain-suite/components/retention-playbook/strategy-tiles";
import { NsShell } from "@/features/website/onchain-suite/components/site/ns-shell";
import { SUMMARY } from "@/features/website/onchain-suite/data/retention-playbook";

/**
 * /retention-playbook: the landing page. The hero, then the short case for
 * retention on-chain in one centred column, with no rail. The three growth
 * and retention strategies are the tiles under the hero.
 */
export function RetentionPlaybookPage() {
  return (
    <NsShell>
      <div className={`rp-page ${handFont.variable}`}>
        <LegacyHashRedirect />
        <InitialHashScroll />
        <PlaybookHeader />
        <ReadingProgress />
        <div className="wrap rp">
          <PlaybookHero />
          <StrategyTiles />
          <div className="rp-solo">
            <ChapterShell chapter={SUMMARY} showHead={false} />
          </div>
        </div>
        <Annotator />
      </div>
    </NsShell>
  );
}
