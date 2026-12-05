import { memo } from "react";

import {
  PROFILE_DETAIL_TAB_LABELS,
  PROFILE_DETAIL_TABS,
  type ProfileDetailTab,
} from "@/audience/constants/profile-detail";

interface ProfileTabsBarProps {
  activeTab: ProfileDetailTab;
  onChange: (tab: ProfileDetailTab) => void;
}

export const ProfileTabsBar = memo(function ProfileTabsBar({
  activeTab,
  onChange,
}: ProfileTabsBarProps) {
  return (
    <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
      {PROFILE_DETAIL_TABS.map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={`shrink-0 px-4 py-3 text-sm font-medium transition-colors sm:px-6 ${
            activeTab === tab
              ? "border-b-2 border-primary text-link"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {PROFILE_DETAIL_TAB_LABELS[tab]}
        </button>
      ))}
    </div>
  );
});
