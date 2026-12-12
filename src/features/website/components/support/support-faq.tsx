import { HelpAnchor } from "./help-anchor";
import { SUPPORT_FAQ } from "@/website/data/support-copy";

/**
 * The site's FAQ pattern (the bundle's Faq: native details/summary, styled by
 * .faq in ns.css), with optional links under an answer.
 */
export function SupportFaq() {
  return (
    <section className="faq sp-faq" aria-labelledby="faq-h">
      <div>
        <p className="ab-kicker rv">FAQ</p>
        <h2 className="h2 rv" id="faq-h">
          Common questions
        </h2>
      </div>
      <div className="faq-list">
        {SUPPORT_FAQ.map((f) => (
          <details key={f.q} className="rv">
            <summary>
              <h3 className="faq-q">{f.q}</h3>
              <span aria-hidden="true">+</span>
            </summary>
            <p>{f.a}</p>
            {f.links ? (
              <p className="sp-faq-links">
                {f.links.map((l) => (
                  <HelpAnchor key={l.href} link={l} />
                ))}
              </p>
            ) : null}
          </details>
        ))}
      </div>
    </section>
  );
}
