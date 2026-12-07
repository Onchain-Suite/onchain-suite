import { ChartLineData01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon, SectionEmpty } from "@/components/common";

import { PRIVATE_ROUTES } from "@/config/app-routes";

const ChartBarIcon = hugeicon(ChartLineData01Icon, "ChartBarIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

/** Analytics before any source is connected (v2.7 reference teaching state). */
export function AnalyticsEmpty() {
  return (
    <div className="an">
      <header className="an-head">
        <div>
          <h1>Analytics</h1>
        </div>
      </header>
      <SectionEmpty
        icon={ChartBarIcon}
        title="No numbers yet"
        body="Dashboards chart what your audience and campaigns do: sign-ups, sends, opens, clicks and events from your app. Connect any one source and the default Dashboard starts filling in."
        waits={false}
        action={{
          label: "Connect a source",
          href: PRIVATE_ROUTES.INTEGRATIONS,
          icon: PlusIcon,
        }}
        onChain="Holders, mints and on-chain conversions join in once a contract is indexed."
        preview={{
          kind: "chart",
          tiles: ["Contacts reached", "Opens and clicks", "Sign-ups"],
        }}
      />
    </div>
  );
}
