import type { ReactNode } from "react";

import SectionHeader from "./section-header";
import { INAPP_SECTION_COPY } from "@/settings/constants/inapp-sections";
import type { InAppPanel } from "@/settings/constants/inapp-settings";

interface InAppSectionProps {
  panel: InAppPanel;
  /** This section's panel is the one toggled open. */
  active: boolean;
  onToggle: (panel: InAppPanel) => void;
  /** Open the panel even when not toggled (e.g. a secret still to copy). */
  forceOpen?: boolean;
  /** Summary line under the title. */
  summary?: ReactNode;
  /** The panel, rendered only while open. */
  children: ReactNode;
}

/** A titled, collapsible block: header with a toggle, then its panel. */
const InAppSection = ({
  panel,
  active,
  onToggle,
  forceOpen = false,
  summary,
  children,
}: InAppSectionProps) => {
  const { title, description, openLabel, closeLabel } =
    INAPP_SECTION_COPY[panel];
  return (
    <div className="space-y-3 border-t border-border/60 pt-6">
      <SectionHeader
        title={title}
        description={description}
        toggleLabel={active ? closeLabel : openLabel}
        onToggle={() => onToggle(panel)}
      >
        {summary}
      </SectionHeader>
      {active || forceOpen ? children : null}
    </div>
  );
};

export default InAppSection;
