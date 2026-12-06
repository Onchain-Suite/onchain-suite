"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { intelligenceKeys } from "@/intelligence/intelligence.queries";
import {
  type IntelligenceQuerySuggestionTrackRequest,
  intelligenceService,
} from "@/intelligence/intelligence.service";
import type { ConversionKind, SegmentResult } from "@/intelligence/types/query";

export interface UseQueryConversionsParams {
  /** The stored query the result actions point at. */
  queryId: string | null;
  trackSuggestionInteraction: (
    payload: IntelligenceQuerySuggestionTrackRequest
  ) => Promise<void>;
  setActiveTab: (tab: string) => void;
}

export interface UseQueryConversionsResult {
  /** Wallets to seed a segment from when the answer has no stored query. */
  setSegmentWallets: (wallets: string[]) => void;
  saveReportMutation: ReturnType<typeof useSaveReport>;
  createSegmentMutation: ReturnType<typeof useCreateSegment>;
  createCampaignMutation: ReturnType<typeof useCreateCampaign>;
  nameDialogOpen: boolean;
  setNameDialogOpen: (open: boolean) => void;
  nameDialogKind: ConversionKind;
  nameDialogValue: string;
  setNameDialogValue: (value: string) => void;
  openNameDialog: (kind: ConversionKind) => void;
  submitNameDialog: () => void;
  /** Result of a successful "Create segment"; drives the confirmation dialog. */
  segmentResult: SegmentResult | null;
  setSegmentResult: (result: SegmentResult | null) => void;
  handleSaveReport: () => void;
  handleCreateSegment: () => void;
  handleCreateCampaign: () => void;
}

function useSaveReport({
  queryId,
  trackSuggestionInteraction,
  setActiveTab,
}: UseQueryConversionsParams) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!queryId) throw new Error("No query to save");
      return intelligenceService.saveQuery(queryId, { name });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: intelligenceKeys.reports(),
      });
      await queryClient.invalidateQueries({
        queryKey: intelligenceKeys.reportsMetrics(),
      });
      await queryClient.invalidateQueries({
        queryKey: intelligenceKeys.reportsSummary(),
      });
      toast.success("Report saved");
      trackSuggestionInteraction({
        saved: true,
        metadata: { destination: "report" },
      });
      setActiveTab("reports");
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to save report";
      toast.error(message);
    },
  });
}

function useCreateSegment(
  { queryId, trackSuggestionInteraction }: UseQueryConversionsParams,
  segmentWallets: string[],
  setSegmentResult: (result: SegmentResult | null) => void
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      // A stored query is preferred; an agentic/onchain answer has none, so seed
      // the segment from the answer's own wallet rows instead.
      if (queryId) {
        return intelligenceService.createSegmentFromQuery({ queryId, name });
      }
      if (segmentWallets.length > 0) {
        return intelligenceService.createSegmentFromWallets({
          wallets: segmentWallets,
          name,
        });
      }
      throw new Error("No wallets in this result to build a segment from");
    },
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({
        queryKey: intelligenceKeys.segments(),
      });
      await queryClient.invalidateQueries({
        queryKey: intelligenceKeys.segmentsMetrics(),
      });
      trackSuggestionInteraction({
        convertedToSegment: true,
        metadata: { destination: "segment" },
      });
      // Confirmation dialog (profileCount + contactsCreated) instead of an
      // immediate redirect - the user chooses where to go next.
      setSegmentResult({
        segmentId: res.segmentId,
        profileCount:
          typeof res.profileCount === "number" ? res.profileCount : undefined,
        contactsCreated:
          typeof res.contactsCreated === "number"
            ? res.contactsCreated
            : undefined,
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to create segment";
      toast.error(message);
    },
  });
}

function useCreateCampaign({
  queryId,
  trackSuggestionInteraction,
}: UseQueryConversionsParams) {
  return useMutation({
    mutationFn: async (subject: string) => {
      if (!queryId) throw new Error("No query to use");
      return intelligenceService.createCampaignFromQuery({ queryId, subject });
    },
    onSuccess: (res) => {
      trackSuggestionInteraction({
        convertedToCampaign: true,
        metadata: { destination: "campaign" },
      });
      window.location.href = `/campaigns/editor?campaign=${encodeURIComponent(
        res.campaignId
      )}`;
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to create campaign";
      toast.error(message);
    },
  });
}

/** Turning a result into a report, segment or campaign, plus the dialogs that name them. */
export function useQueryConversions(
  params: UseQueryConversionsParams
): UseQueryConversionsResult {
  const [segmentWallets, setSegmentWallets] = useState<string[]>([]);
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [nameDialogKind, setNameDialogKind] =
    useState<ConversionKind>("report");
  const [nameDialogValue, setNameDialogValue] = useState("");
  const [segmentResult, setSegmentResult] = useState<SegmentResult | null>(
    null
  );

  const saveReportMutation = useSaveReport(params);
  const createSegmentMutation = useCreateSegment(
    params,
    segmentWallets,
    setSegmentResult
  );
  const createCampaignMutation = useCreateCampaign(params);

  const openNameDialog = useCallback((kind: ConversionKind) => {
    setNameDialogKind(kind);
    setNameDialogValue("");
    setNameDialogOpen(true);
  }, []);

  const handleSaveReport = useCallback(
    () => openNameDialog("report"),
    [openNameDialog]
  );
  const handleCreateSegment = useCallback(
    () => openNameDialog("segment"),
    [openNameDialog]
  );
  const handleCreateCampaign = useCallback(
    () => openNameDialog("campaign"),
    [openNameDialog]
  );

  const submitNameDialog = useCallback(() => {
    if (nameDialogKind === "campaign") {
      setNameDialogOpen(false);
      createCampaignMutation.mutate(nameDialogValue.trim());
      return;
    }
    const trimmed = nameDialogValue.trim();
    if (trimmed.length === 0) {
      toast.error("Name is required");
      return;
    }
    setNameDialogOpen(false);
    if (nameDialogKind === "report") {
      saveReportMutation.mutate(trimmed);
      return;
    }
    createSegmentMutation.mutate(trimmed);
  }, [
    createCampaignMutation,
    createSegmentMutation,
    nameDialogKind,
    nameDialogValue,
    saveReportMutation,
  ]);

  return {
    setSegmentWallets,
    saveReportMutation,
    createSegmentMutation,
    createCampaignMutation,
    nameDialogOpen,
    setNameDialogOpen,
    nameDialogKind,
    nameDialogValue,
    setNameDialogValue,
    openNameDialog,
    submitNameDialog,
    segmentResult,
    setSegmentResult,
    handleSaveReport,
    handleCreateSegment,
    handleCreateCampaign,
  };
}
