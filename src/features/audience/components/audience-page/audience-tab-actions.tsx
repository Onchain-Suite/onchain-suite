import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { FilterChips } from "@/components/page/filter-chips";
import { Button } from "@/components/ui/button";

import type { AudienceTab } from "@/audience/components/audience-answer-line";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface AudienceTabActionsProps {
  activeTab: AudienceTab;
  showSuppressed: boolean;
  total: number;
  suppressed: number | undefined;
  creatingTag: boolean;
  creatingList: boolean;
  onShowSuppressed: (show: boolean) => void;
  onNewTag: () => void;
  onNewList: () => void;
}

/** The tab bar's trailing slot: the Contacts filter chips or the Lists "new" buttons. */
export const AudienceTabActions = memo(function AudienceTabActions({
  activeTab,
  showSuppressed,
  total,
  suppressed,
  creatingTag,
  creatingList,
  onShowSuppressed,
  onNewTag,
  onNewList,
}: AudienceTabActionsProps) {
  if (activeTab === "contacts") {
    return (
      <FilterChips
        label="Show contacts"
        value={showSuppressed ? "suppressed" : "all"}
        onChange={(key) => onShowSuppressed(key === "suppressed")}
        chips={[
          { key: "all", label: "Everyone", count: total },
          { key: "suppressed", label: "Suppressed", count: suppressed ?? 0 },
        ]}
      />
    );
  }
  if (activeTab !== "lists") return null;
  return (
    <>
      {!creatingTag ? (
        <Button size="sm" variant="outline" onClick={onNewTag}>
          New tag
        </Button>
      ) : null}
      {!creatingList ? (
        <Button size="sm" onClick={onNewList}>
          <PlusIcon aria-hidden="true" className="mr-1.5 h-4 w-4" />
          New list
        </Button>
      ) : null}
    </>
  );
});
