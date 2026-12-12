import "./support.css";
import { HelpChannels } from "./help-channels";
import { IntegrationHelp } from "./integration-help";
import { SupportFaq } from "./support-faq";
import { SupportOrbit } from "./support-orbit";
import { SITE_URL } from "@/website/data/brand-facts";
import { SUPPORT_EMAIL, SUPPORT_HERO } from "@/website/data/support-copy";
import { ORBIT_LABEL } from "@/website/data/support-integrations";

const PAGE_URL = `${SITE_URL}/support`;

// ContactPage, linked to the site-wide Organization, with the support inbox.
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  "@id": PAGE_URL,
  url: PAGE_URL,
  name: "OnchainSuite support",
  description: SUPPORT_HERO.sub,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  about: { "@id": `${SITE_URL}/#organization` },
  mainEntity: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: SUPPORT_EMAIL,
    url: PAGE_URL,
  },
};

/**
 * /support: where to get help, plus the landing spot for app directory
 * listings (Support URL). A Server Component end to end; the only client code
 * is PlayWhenVisible, which pauses the hero loops while they are off screen.
 */
export function SupportBody() {
  return (
    <div className="wrap">
      <script
        type="application/ld+json"
        // A compile-time constant (no user input).
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />

      <section className="phero sp-hero" aria-labelledby="sp-h1">
        <p className="tag load">{SUPPORT_HERO.kicker}</p>
        <h1 className="h1 load" id="sp-h1" style={{ animationDelay: ".08s" }}>
          {SUPPORT_HERO.title}
        </h1>
        <p className="sub load" style={{ animationDelay: ".16s" }}>
          {SUPPORT_HERO.sub}
        </p>
        <div className="ctas load" style={{ animationDelay: ".24s" }}>
          <a className="btn solid lg" href={SUPPORT_HERO.primary.href}>
            {SUPPORT_HERO.primary.label}
          </a>
          <a
            className="btn lg"
            href={SUPPORT_HERO.secondary.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {SUPPORT_HERO.secondary.label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <SupportOrbit />
        <p className="sr-only">{ORBIT_LABEL}</p>
      </section>

      <HelpChannels />
      <IntegrationHelp />
      <SupportFaq />
    </div>
  );
}
