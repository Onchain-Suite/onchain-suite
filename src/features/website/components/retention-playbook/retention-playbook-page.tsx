import "./playbook-styles";
import { Annotator } from "@/website/components/retention-playbook/annotator";
import { ChapterShell } from "@/website/components/retention-playbook/chapter-shell";
import { InitialHashScroll } from "@/website/components/retention-playbook/initial-hash-scroll";
import { LegacyHashRedirect } from "@/website/components/retention-playbook/legacy-hash-redirect";
import { handFont } from "@/website/components/retention-playbook/playbook-fonts";
import { PlaybookHeader } from "@/website/components/retention-playbook/playbook-header";
import { ReadingProgress } from "@/website/components/retention-playbook/reading-progress";
import { PlaybookHero } from "@/website/components/retention-playbook/sections/playbook-hero";
import { StrategyTiles } from "@/website/components/retention-playbook/strategy-tiles";
import { NsShell } from "@/website/components/site/ns-shell";
import { SUMMARY } from "@/website/data/retention-playbook";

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
