"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { connectionsQueries } from "@/integrations";
import { REVENUE_EVENTS_COPY } from "@/settings/constants/revenue-events";
import {
  projectSettingsQueries,
  projectSettingsService,
} from "@/settings/project-settings.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import {
  MAX_REVENUE_EVENTS,
  sanitizeRevenueEvents,
  validateRevenueEvents,
} from "@/settings/utils/project-value";
import {
  appendBlankRow,
  catalogEventNames,
  indexRevenueEventIssues,
  patchRowById,
  removeRowById,
  type RevenueEventDraftRow,
  type RevenueEventRowErrors,
  type RevenueEventRowPatch,
  toDraftRows,
} from "@/settings/utils/revenue-event-rows";

export interface UseRevenueEventsResult {
  rows: RevenueEventDraftRow[];
  rowErrors: Record<number, RevenueEventRowErrors>;
  listIssue: string | undefined;
  catalogNames: string[];
  /** Project settings have loaded, so rows can be added. */
  ready: boolean;
  isLoading: boolean;
  /** The settings read failed, so the empty `rows` are not "no events". */
  isError: boolean;
  /** Read the settings again after a failure. */
  retry: () => void;
  atLimit: boolean;
  /** There are unsaved edits. */
  isDirty: boolean;
  hasIssues: boolean;
  isSaving: boolean;
  addRow: () => void;
  updateRow: (id: string, patch: RevenueEventRowPatch) => void;
  removeRow: (id: string) => void;
  discard: () => void;
  save: () => void;
}

/**
 * Revenue events card logic. The editor shows what is saved until the first
 * edit; the edits live in `draft` (null = no unsaved edits) and are written
 * back through the project settings PUT.
 */
export function useRevenueEvents(): UseRevenueEventsResult {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const nextId = useRef(0);
  const [draft, setDraft] = useState<RevenueEventDraftRow[] | null>(null);

  const settingsQuery = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled: Boolean(organizationId),
  });
  // Same key and fetcher as the Integrations events tab, so they share a cache.
  const catalogQuery = useQuery({
    ...connectionsQueries.eventsCatalog(organizationId),
    enabled: Boolean(organizationId),
  });

  const settings = settingsQuery.data;
  const saved = useMemo(
    () => toDraftRows(settings?.revenueEvents),
    [settings?.revenueEvents]
  );
  const rows = draft ?? saved;
  const issues = useMemo(() => validateRevenueEvents(rows), [rows]);
  const indexed = useMemo(() => indexRevenueEventIssues(issues), [issues]);
  const catalogNames = useMemo(
    () => catalogEventNames(catalogQuery.data),
    [catalogQuery.data]
  );

  const edit = useStableCallback(
    (update: (current: RevenueEventDraftRow[]) => RevenueEventDraftRow[]) =>
      setDraft((current) => update(current ?? saved))
  );

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!settings) throw new Error(REVENUE_EVENTS_COPY.notLoaded);
      if (issues.length > 0) throw new Error(REVENUE_EVENTS_COPY.fixRows);
      return projectSettingsService.saveProjectSettings(
        { ...settings, revenueEvents: sanitizeRevenueEvents(rows) },
        organizationId ?? undefined
      );
    },
    onSuccess: (next) => {
      queryClient.setQueryData(
        projectSettingsQueries.detail(organizationId).queryKey,
        next
      );
      setDraft(null);
      toast.success(REVENUE_EVENTS_COPY.saved);
    },
    onError: (error: unknown) =>
      toast.error(errorOrFallback(error, REVENUE_EVENTS_COPY.saveFailed)),
  });

  return {
    rows,
    rowErrors: indexed.byRow,
    listIssue: indexed.list,
    catalogNames,
    ready: Boolean(settings),
    isLoading: settingsQuery.isLoading,
    isError: settingsQuery.isError && !settings,
    retry: () => {
      settingsQuery.refetch();
    },
    atLimit: rows.length >= MAX_REVENUE_EVENTS,
    isDirty: draft !== null,
    hasIssues: issues.length > 0,
    isSaving: saveMutation.isPending,
    addRow: useStableCallback(() => {
      const id = `new-${nextId.current++}`;
      edit((current) => appendBlankRow(current, id));
    }),
    updateRow: useStableCallback((id: string, patch: RevenueEventRowPatch) =>
      edit((current) => patchRowById(current, id, patch))
    ),
    removeRow: useStableCallback((id: string) =>
      edit((current) => removeRowById(current, id))
    ),
    discard: useStableCallback(() => setDraft(null)),
    save: useStableCallback(() => saveMutation.mutate()),
  };
}
