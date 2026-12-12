import {
  BookOpen01Icon,
  JusticeScale01Icon,
  Mail01Icon,
  Shield01Icon,
} from "@hugeicons/core-free-icons";

import { Icon, type IconSvgElement } from "@/components/common";

import { HelpAnchor } from "./help-anchor";
import { HELP_CHANNELS, type HelpChannel } from "@/website/data/support-copy";

// Explicit id -> icon map: only the four glyphs this section uses ship.
const ICONS: Record<HelpChannel["id"], IconSvgElement> = {
  email: Mail01Icon,
  docs: BookOpen01Icon,
  security: Shield01Icon,
  legal: JusticeScale01Icon,
};

/** "Ways to get help": four columns on the site's .cards grid. */
export function HelpChannels() {
  return (
    <section className="log" aria-labelledby="sp-ways-h">
      <div className="log-h">
        <p className="ab-kicker rv">Ways to get help</p>
        <h2 className="h2 rv" id="sp-ways-h">
          Find the right place to ask.{" "}
          <span>Most how-to questions are answered in the docs.</span>
        </h2>
      </div>
      <div className="cards sp-ways">
        {HELP_CHANNELS.map((c) => (
          <div key={c.id} className="rv">
            <span className="sp-ic">
              <Icon icon={ICONS[c.id]} />
            </span>
            <small>{c.kicker}</small>
            <h3 className="h4">{c.title}</h3>
            <p>{c.body}</p>
            <ul>
              {c.links.map((l) => (
                <li key={l.href}>
                  <HelpAnchor link={l} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
