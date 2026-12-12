"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useStableCallback } from "@/hooks/client/use-stable-callback";

import {
  intelligenceKeys,
  intelligenceQueries,
  intelligenceService,
} from "@/intelligence";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import {
  describeNftAutoDetect,
  describeNftEnrichmentSet,
  describeNftEnrichmentStatus,
} from "@/settings/utils/nft-enrichment";

export interface UseNftEnrichmentResult {
  hasOrg: boolean;
  enabled: boolean;
  /** Sentence under the switch; undefined while the setting is unknown. */
  statusText: string | undefined;
  /** The setting failed to load (the card shows a retry). */
  isError: boolean;
  /** The setting is loading, so "unknown" is temporary. */
  isLoading: boolean;
  retry: () => void;
  /** Switch is locked: a save is in flight or the setting is unknown (loading or failed). */
  busy: boolean;
  isDetecting: boolean;
  setEnabled: (next: boolean) => void;
  autoDetect: () => void;
}

/** NFT enrichment card logic: the per-org setting, the switch and the scan. */
export function useNftEnrichment(): UseNftEnrichmentResult {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();

  const query = useQuery({
    ...intelligenceQueries.nftEnrichment(organizationId),
    enabled: Boolean(organizationId),
  });
  const includeNfts = query.data?.includeNfts;

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: intelligenceKeys.nftEnrichment(organizationId),
    });

  const setMutation = useMutation({
    mutationFn: (next: boolean) =>
      intelligenceService.setNftEnrichment(next, organizationId ?? undefined),
    onSuccess: async (res) => {
      await invalidate();
      toast.success(describeNftEnrichmentSet(res.includeNfts));
    },
    onError: (e) =>
      toast.error(errorOrFallback(e, "Couldn't update NFT enrichment")),
  });

  const detectMutation = useMutation({
    mutationFn: () =>
      intelligenceService.autoDetectNftEnrichment(organizationId ?? undefined),
    onSuccess: async (res) => {
      await invalidate();
      const { tone, message } = describeNftAutoDetect(res);
      toast[tone](message);
    },
    onError: (e) => toast.error(errorOrFallback(e, "Couldn't scan contracts")),
  });

  return {
    hasOrg: Boolean(organizationId),
    enabled: includeNfts === true,
    statusText: describeNftEnrichmentStatus(includeNfts),
    isError: query.isError,
    isLoading: query.isLoading,
    retry: useStableCallback(() => {
      query.refetch();
    }),
    busy: setMutation.isPending || query.isLoading || query.isError,
    isDetecting: detectMutation.isPending,
    setEnabled: useStableCallback((next: boolean) => setMutation.mutate(next)),
    autoDetect: useStableCallback(() => detectMutation.mutate()),
  };
}
