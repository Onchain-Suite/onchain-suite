import "./integration-help.css";
import { IntegrationFilter } from "./integration-filter";
import { IntegrationGroup } from "./integration-group";
import { CONNECTING_STEPS } from "@/website/data/support-copy";
import { SUPPORT_CATALOG } from "@/website/utils/support-catalog";

/**
 * For people arriving from an app directory: how connecting works, then every
 * integration the app offers today, grouped the way the app groups them, each
 * tile opening it in the app. The groups render here on the server; the chips
 * above them are the only client code.
 */
export function IntegrationHelp() {
  const groups = SUPPORT_CATALOG.map((g) => ({
    id: g.id,
    label: g.label,
    count: g.tiles.length,
    content: <IntegrationGroup group={g} />,
  }));
  return (
    <section className="log" aria-labelledby="sp-int-h">
      <div className="log-h">
        <p className="ab-kicker rv">Integration help</p>
        <h2 className="h2 rv" id="sp-int-h">
          Connecting an app.{" "}
          <span>Came here from an app directory? Find it below.</span>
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

      <div className="sp-catalog rv">
        <IntegrationFilter groups={groups} controls="sp-int-groups" />
      </div>
    </section>
  );
}
