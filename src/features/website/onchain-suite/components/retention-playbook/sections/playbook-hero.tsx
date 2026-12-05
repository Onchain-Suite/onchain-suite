import { HeroActions } from "@/features/website/onchain-suite/components/retention-playbook/hero-actions";
import { HeroVisual } from "@/features/website/onchain-suite/components/retention-playbook/hero-visual";
import { HERO } from "@/features/website/onchain-suite/data/retention-playbook";

/** Headline, subheadline, the booking button and the Slipping window. */
export function PlaybookHero() {
  return (
    <section className="rp-hero" aria-labelledby="rp-title">
      <h1 className="h1 load" id="rp-title" style={{ animationDelay: ".06s" }}>
        {HERO.title}
      </h1>
      <p className="sub load" style={{ animationDelay: ".12s" }}>
        {HERO.subtitle}
      </p>
      <HeroActions />
      <HeroVisual />
    </section>
  );
}
