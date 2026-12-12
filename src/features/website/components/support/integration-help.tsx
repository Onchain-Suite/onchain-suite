import { BrandLogoImage } from "./brand-logo-image";
import { CONNECTING_STEPS } from "@/website/data/support-copy";
import { SUPPORT_INTEGRATIONS } from "@/website/data/support-integrations";
import { integrationConnectUrl } from "@/website/utils/support-links";

const TAB_LABEL = { migrate: "Migrate", apps: "Apps" } as const;
// The .logos grid is five columns on desktop; pad the last row with empty
// cells (hidden on the two-column mobile grid, where 12 tiles fill evenly).
const COLS = 5;
const FILLERS = (COLS - (SUPPORT_INTEGRATIONS.length % COLS)) % COLS;

/**
 * For people arriving from an app directory: how connecting works, then one
 * tile per integration that opens it in the app. Tiles reuse the site's
 * .logos grid so they match the partner rows elsewhere on the site.
 */
export function IntegrationHelp() {
  return (
    <section className="log" aria-labelledby="sp-int-h">
      <div className="log-h">
        <p className="ab-kicker rv">Integration help</p>
        <h2 className="h2 rv" id="sp-int-h">
          Connecting an app.{" "}
          <span>Came here from an app directory? Start with these.</span>
        </h2>
      </div>

      <ol className="steps3n sp-steps">
        {CONNECTING_STEPS.map((s, i) => (
          <li key={s.title} className="rv">
            <i>{String(i + 1).padStart(2, "0")}</i>
            <b>{s.title}</b>
            <span>{s.body}</span>
          </li>
        ))}
      </ol>

      {/* Anchors sit directly in .logos (the site's grid styles its direct
          children); the heading above names the group. */}
      <div className="logos sp-int">
        {SUPPORT_INTEGRATIONS.map((it) => (
          <a key={it.id} href={integrationConnectUrl(it.tab, it.id)}>
            {it.logo ? (
              <BrandLogoImage logo={it.logo} box={40} />
            ) : (
              <span className="sp-mono" aria-hidden="true">
                {it.name[0]?.toUpperCase()}
              </span>
            )}
            <span>
              <span className="sr-only">Connect </span>
              {it.name}
              <span className="sr-only"> in OnchainSuite,</span>
            </span>
            <small>{TAB_LABEL[it.tab]}</small>
          </a>
        ))}
        {Array.from({ length: FILLERS }, (_, i) => (
          <div key={`fill-${i}`} className="fill desk" aria-hidden="true" />
        ))}
      </div>
    </section>
  );
}
