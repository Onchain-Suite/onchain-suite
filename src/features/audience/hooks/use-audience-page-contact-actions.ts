"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { AudienceProfile } from "../audience.service";
import { audienceService } from "../audience.service";
import {
  AUDIENCE_OVERVIEW_KEY,
  AUDIENCE_SEGMENTS_KEY,
  AUDIENCE_TAGS_KEY,
} from "../constants/audience-page";
import type { AddToSegmentVars, SlideTagVars } from "../types/audience-page";
import {
  buildEmailRecipients,
  selectedWalletAddresses,
} from "../utils/audience-page-contacts";
import type { ContactRow } from "../utils/contact-row";
import { AUDIENCE_PROFILES_KEY } from "./use-contact-fields";

interface UseAudiencePageContactActionsParams {
  rows: ContactRow[];
  profileById: ReadonlyMap<string, AudienceProfile>;
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  availableTags: string[];
  flashCopied: (id: string) => void;
}

/** Creates the tags that don't exist yet; a failed create is skipped. */
async function ensureTags(tags: string[], existing: string[]) {
  const known = new Set(existing);
  await Promise.all(
    tags
      .filter((t) => !known.has(t))
      .map((t) => audienceService.createTag({ name: t }).catch(() => null))
  );
}

/**
 * Everything a contact can have done to it from the Contacts tab: bulk delete,
 * tag, compose, the slide-in panel (tag, add to list, send test) and copying a
 * wallet address.
 */
export function useAudiencePageContactActions({
  rows,
  profileById,
  selectedIds,
  setSelectedIds,
  availableTags,
  flashCopied,
}: UseAudiencePageContactActionsParams) {
  const queryClient = useQueryClient();
  const [composeOpen, setComposeOpen] = useState(false);
  // Clicking a contact opens a slide-in detail panel (not a full-page nav).
  const [selectedProfile, setSelectedProfile] =
    useState<AudienceProfile | null>(null);
  const [slideOpen, setSlideOpen] = useState(false);

  const emailRecipients = useMemo(
    () => buildEmailRecipients(rows, selectedIds),
    [rows, selectedIds]
  );
  const selectedWallets = useMemo(
    () => selectedWalletAddresses(rows, selectedIds),
    [rows, selectedIds]
  );

  const deleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => audienceService.deleteProfile(id)));
    },
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_OVERVIEW_KEY });
    },
  });

  const applyTagsMutation = useMutation({
    mutationFn: async (tags: string[]) => {
      await ensureTags(tags, availableTags);
      await Promise.all(
        selectedIds.map((id) =>
          audienceService.addTagsToProfile(id, { tags }).catch(() => null)
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_TAGS_KEY });
    },
  });

  // Apply tags to a single profile (from the slide-in panel).
  const slideTagMutation = useMutation({
    mutationFn: async (input: SlideTagVars) => {
      await ensureTags(input.tags, availableTags);
      await audienceService
        .addTagsToProfile(input.profileId, { tags: input.tags })
        .catch(() => null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_TAGS_KEY });
    },
  });

  const addToSegmentMutation = useMutation({
    mutationFn: (input: AddToSegmentVars) =>
      audienceService.addSegmentMembers(input.segmentId, [input.profileId]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_SEGMENTS_KEY });
      toast.success("Added to list.");
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to add to list"),
  });

  const openContact = useStableCallback((id: string) => {
    const profile = profileById.get(id);
    if (!profile) return;
    setSelectedProfile(profile);
    setSlideOpen(true);
  });

  const sendTestFromSlide = useStableCallback((profile: AudienceProfile) => {
    setSelectedIds([profile.id]);
    setSlideOpen(false);
    setComposeOpen(true);
  });

  const copyWallet = useStableCallback((row: ContactRow) => {
    if (!row.walletFull) return;
    navigator.clipboard?.writeText(row.walletFull).then(
      () => flashCopied(row.id),
      () => undefined
    );
  });

  const applyTags = useStableCallback((tags: string[]) =>
    applyTagsMutation.mutateAsync(tags)
  );
  const applySlideTags = useStableCallback(
    (profileId: string, tags: string[]) =>
      slideTagMutation.mutateAsync({ profileId, tags })
  );
  const addToSegment = useStableCallback(
    (segmentId: string, profileId: string) =>
      addToSegmentMutation.mutate({ segmentId, profileId })
  );
  const deleteSelected = useStableCallback(() =>
    deleteMutation.mutate(selectedIds)
  );
  const openCompose = useStableCallback(() => setComposeOpen(true));

  return {
    emailRecipients,
    selectedWallets,
    composeOpen,
    setComposeOpen,
    openCompose,
    selectedProfile,
    slideOpen,
    setSlideOpen,
    openContact,
    sendTestFromSlide,
    copyWallet,
    applyTags,
    applyingTags: applyTagsMutation.isPending,
    applySlideTags,
    applyingSlideTags: slideTagMutation.isPending,
    addToSegment,
    addingToSegment: addToSegmentMutation.isPending,
    deleteSelected,
    deleting: deleteMutation.isPending,
  };
}
