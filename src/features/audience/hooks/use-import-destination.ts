"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { audienceQueries, audienceService } from "@/audience/audience.service";
import { parseImportTags } from "@/audience/utils/import-export/import-format";
import { projectSettingsQueries } from "@/settings";

/**
 * Where an import lands: the list (required by the backend, 400
 * IMPORT_LIST_REQUIRED otherwise), optional tags, and the chain wallets are
 * enriched on.
 */
export function useImportDestination() {
  // The backend requires every import to land in a list, so the user must
  // choose or create one before uploading; tags are recommended but optional
  // (applied on top of the list's own tags).
  const [selectedListId, setSelectedListId] = useState<string>("");
  const [importTags, setImportTags] = useState<string>("");
  const [newListName, setNewListName] = useState<string>("");
  // Chain every wallet in this import is enriched on (a per-row Chain column
  // still wins). Required so an ADI file is enriched on ADI, not eth-mainnet.
  const [selectedChain, setSelectedChain] = useState<string>("");

  const { organizationId } = useAccountOrg();
  const chainsQuery = useQuery({
    ...projectSettingsQueries.supportedChains(organizationId),
    enabled: Boolean(organizationId),
  });
  const supportedChains = useMemo(
    () =>
      (chainsQuery.data ?? [])
        .slice()
        .sort(
          (a, b) =>
            Number(a.testnet) - Number(b.testnet) ||
            a.label.localeCompare(b.label)
        ),
    [chainsQuery.data]
  );

  const listsQuery = useQuery({
    ...audienceQueries.segments({ limit: 100 }),
  });
  const importLists = useMemo(
    () =>
      (listsQuery.data ?? []).filter(
        (s) => s.name.trim().toLowerCase() !== "suppressed"
      ),
    [listsQuery.data]
  );
  const createListMutation = useMutation({
    mutationFn: (name: string) => audienceService.createSegment({ name }),
    onSuccess: async (seg) => {
      setSelectedListId(seg.id);
      setNewListName("");
      await listsQuery.refetch();
      toast.success(`List "${seg.name}" created - contacts will land here.`);
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't create the list."),
  });

  const importTagList = useMemo(
    () => parseImportTags(importTags),
    [importTags]
  );

  return {
    selectedListId,
    setSelectedListId,
    importTags,
    setImportTags,
    newListName,
    setNewListName,
    selectedChain,
    setSelectedChain,
    chainsLoading: chainsQuery.isLoading,
    supportedChains,
    listsLoading: listsQuery.isLoading,
    importLists,
    createListMutation,
    importTagList,
  };
}

export type ImportDestination = ReturnType<typeof useImportDestination>;
