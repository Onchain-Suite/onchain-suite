"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PRIVATE_ROUTES } from "@/config/app-routes";
import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { campaignKeys, campaignQueries } from "@/campaigns/campaigns.queries";
import { campaignsService } from "@/campaigns/campaigns.service";
import type { Campaign } from "@/campaigns/types/campaign";

/** Duplicate, edit navigation and inline rename for the detail header. */
export function useCampaignDetailActions(
  id: string,
  campaign: Campaign | undefined
) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const duplicateMutation = useMutation({
    mutationFn: () => campaignsService.duplicateCampaign(id),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: campaignKeys.list() });
      if (created?.id) {
        router.push(`${PRIVATE_ROUTES.NEW_CAMPAIGN}?campaign=${created.id}`);
      }
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to duplicate"),
  });

  // Inline title rename - name-only PUT that works whatever the status (the
  // name isn't locked after a campaign is sent).
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const renameMutation = useMutation({
    mutationFn: (next: string) =>
      campaignsService.updateCampaign(id, { name: next }),
    onSuccess: (_res, next) => {
      queryClient.setQueryData<Campaign | undefined>(
        campaignQueries.detail(id).queryKey,
        (prev) => (prev ? { ...prev, name: next } : prev)
      );
      queryClient.invalidateQueries({ queryKey: campaignKeys.list() });
      setIsEditingName(false);
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Couldn't rename campaign"),
  });

  const startRename = useStableCallback(() => {
    setNameDraft(campaign?.name ?? "");
    setIsEditingName(true);
  });
  const cancelRename = useStableCallback(() => {
    setNameDraft(campaign?.name ?? "");
    setIsEditingName(false);
  });
  const submitRename = useStableCallback(() => {
    const next = nameDraft.trim();
    if (!next || next === campaign?.name) {
      setIsEditingName(false);
      return;
    }
    renameMutation.mutate(next);
  });
  const duplicate = useStableCallback(() => duplicateMutation.mutate());
  const edit = useStableCallback(() =>
    router.push(`${PRIVATE_ROUTES.NEW_CAMPAIGN}?campaign=${id}`)
  );

  return {
    isEditingName,
    nameDraft,
    setNameDraft,
    isRenaming: renameMutation.isPending,
    isDuplicating: duplicateMutation.isPending,
    startRename,
    cancelRename,
    submitRename,
    duplicate,
    edit,
  };
}
