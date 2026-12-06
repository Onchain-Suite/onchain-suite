import { useEffect, useState } from "react";

import {
  AUTOMATION_LIST_DEFAULT_TAB,
  AUTOMATION_LIST_LIMIT,
} from "../constants/automation-list";
import type { Automation } from "@/automation/types";

export interface DeleteModalState {
  show: boolean;
  automation: Automation | null;
}

const CLOSED: DeleteModalState = { show: false, automation: null };

/** The list's ephemeral view state: tab, search draft, page and the delete dialog. */
export function useAutomationListState() {
  const [activeTab, setActiveTab] = useState<string>(
    AUTOMATION_LIST_DEFAULT_TAB
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>(CLOSED);

  const normalizedSearch = searchQuery.trim();

  // A new tab or search starts back at page 1.
  useEffect(() => {
    setPage(1);
  }, [activeTab, normalizedSearch]);

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    normalizedSearch,
    page,
    setPage,
    limit: AUTOMATION_LIST_LIMIT,
    deleteModal,
    openDelete: (automation: Automation) =>
      setDeleteModal({ show: true, automation }),
    closeDelete: () => setDeleteModal(CLOSED),
  };
}
