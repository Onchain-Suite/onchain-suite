import { memo, useMemo } from "react";

import { AudienceEmptyText } from "@/campaigns/components/campaign-form/audience/audience-empty-text";
import { ContactsPicker } from "@/campaigns/components/campaign-form/audience/contacts-picker";
import { EveryoneOption } from "@/campaigns/components/campaign-form/audience/everyone-option";
import { SelectList } from "@/campaigns/components/campaign-form/audience/select-list";
import type { ContactOption } from "@/campaigns/components/campaign-form/audience-selector";
import type { SendTab } from "@/campaigns/constants/audience-step";
import type { List, Segment } from "@/campaigns/types";
import { listRows, segmentRows } from "@/campaigns/utils/audience-step-rows";

interface AudienceTabPanelProps {
  sendTab: SendTab;
  isWalletChannel: boolean;
  isTelegram: boolean;
  isPush: boolean;
  selectedAudiences: readonly string[];
  allSelected: boolean;
  everyoneReachable: number | null;
  segments: Segment[];
  segmentsLoading: boolean;
  lists: List[];
  tags: List[];
  contacts: ContactOption[];
  contactsLoading: boolean;
  contactSearch: string;
  onContactSearch: (value: string) => void;
  onToggle: (id: string) => void;
  onToggleEveryone: () => void;
}

const NO_ROWS: never[] = [];

/** The body of the "Send to" picker for the open tab. */
export const AudienceTabPanel = memo(function AudienceTabPanel({
  sendTab,
  isWalletChannel,
  isTelegram,
  isPush,
  selectedAudiences,
  allSelected,
  everyoneReachable,
  segments,
  segmentsLoading,
  lists,
  tags,
  contacts,
  contactsLoading,
  contactSearch,
  onContactSearch,
  onToggle,
  onToggleEveryone,
}: AudienceTabPanelProps) {
  // `segments`, `lists` and `tags` carry channel-adjusted counts, so each row
  // and the recipient estimate never disagree.
  const rows = useMemo(() => {
    if (sendTab === "segments") return segmentRows(segments, isWalletChannel);
    if (sendTab === "lists") return listRows(lists, isWalletChannel);
    if (sendTab === "tags") return listRows(tags, isWalletChannel);
    return NO_ROWS;
  }, [sendTab, segments, lists, tags, isWalletChannel]);

  if (sendTab === "contacts") {
    return (
      <ContactsPicker
        contacts={contacts}
        loading={contactsLoading}
        isWalletChannel={isWalletChannel}
        selectedAudiences={selectedAudiences}
        committedSearch={contactSearch}
        onCommitSearch={onContactSearch}
        onToggle={onToggle}
      />
    );
  }
  if (sendTab === "everyone") {
    return (
      <EveryoneOption
        allSelected={allSelected}
        isWalletChannel={isWalletChannel}
        isTelegram={isTelegram}
        isPush={isPush}
        everyoneReachable={everyoneReachable}
        onToggle={onToggleEveryone}
      />
    );
  }
  return (
    <SelectList
      rows={rows}
      loading={sendTab === "segments" ? segmentsLoading : false}
      searchPlaceholder={`Search ${sendTab}…`}
      emptyText={<AudienceEmptyText tab={sendTab} />}
      selectedAudiences={selectedAudiences}
      onToggle={onToggle}
    />
  );
});
