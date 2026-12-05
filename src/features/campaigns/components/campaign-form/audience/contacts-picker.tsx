import { memo, useEffect, useMemo, useState } from "react";

import { SelectList } from "@/campaigns/components/campaign-form/audience/select-list";
import type { ContactOption } from "@/campaigns/components/campaign-form/audience-selector";
import {
  CONTACT_SEARCH_DEBOUNCE_MS,
  CONTACTS_PAGE_LIMIT,
} from "@/campaigns/constants/audience-step";
import { contactRows } from "@/campaigns/utils/audience-step-rows";

interface ContactsPickerProps {
  contacts: ContactOption[];
  loading: boolean;
  isWalletChannel: boolean;
  selectedAudiences: readonly string[];
  /** The debounced term the parent queries with. */
  committedSearch: string;
  onCommitSearch: (value: string) => void;
  onToggle: (id: string) => void;
}

/**
 * Contact picker. Large audiences (10k+) can't all render, so the search runs
 * server-side (debounced) and the list shows a page at a time. The keystroke
 * level draft lives here so typing never re-renders the rest of the step.
 */
export const ContactsPicker = memo(function ContactsPicker({
  contacts,
  loading,
  isWalletChannel,
  selectedAudiences,
  committedSearch,
  onCommitSearch,
  onToggle,
}: ContactsPickerProps) {
  const [draft, setDraft] = useState(committedSearch);
  useEffect(() => {
    const id = window.setTimeout(
      () => onCommitSearch(draft.trim()),
      CONTACT_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(id);
  }, [draft, onCommitSearch]);

  const rows = useMemo(
    () => contactRows(contacts, isWalletChannel),
    [contacts, isWalletChannel]
  );

  return (
    <SelectList
      rows={rows}
      loading={loading}
      searchPlaceholder="Search contacts…"
      searchValue={draft}
      onSearchChange={setDraft}
      emptyText={
        committedSearch
          ? "No contacts match your search."
          : "No contacts yet - import a CSV or capture a form."
      }
      footerNote={
        contacts.length >= CONTACTS_PAGE_LIMIT
          ? `Showing the first ${CONTACTS_PAGE_LIMIT.toLocaleString()}. Search by name${isWalletChannel ? "" : " or email"} to find anyone, or send to a segment, list, or Everyone.`
          : null
      }
      selectedAudiences={selectedAudiences}
      onToggle={onToggle}
    />
  );
});
