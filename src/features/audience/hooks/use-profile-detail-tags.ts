import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { audienceService } from "@/audience/audience.service";
import { profileDetailKeys } from "@/audience/hooks/use-profile-detail-queries";

/** Add/remove tag mutations for one profile, with stable handlers. */
export function useProfileDetailTags(id: string, availableTags: string[]) {
  const queryClient = useQueryClient();

  const invalidateProfile = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: profileDetailKeys.root(id) }),
      queryClient.invalidateQueries({ queryKey: profileDetailKeys.tagsRoot() }),
    ]);

  const addTags = useMutation({
    mutationFn: async (nextTags: string[]) => {
      const cleaned = Array.from(
        new Set(nextTags.map((t) => t.trim()).filter((t) => t.length > 0))
      );
      if (cleaned.length === 0) return;
      const known = new Set(availableTags.map((t) => t.toLowerCase()));
      await Promise.all(
        cleaned
          .filter((t) => !known.has(t.toLowerCase()))
          .map((n) =>
            audienceService.createTag({ name: n }).catch(() => undefined)
          )
      );
      await audienceService.addTagsToProfile(id, { tags: cleaned });
    },
    onSuccess: async () => {
      await invalidateProfile();
      toast.success("Tags added");
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Failed to add tags"),
  });

  const removeTag = useMutation({
    mutationFn: (tag: string) => audienceService.removeTagFromProfile(id, tag),
    onSuccess: async () => {
      await invalidateProfile();
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Failed to remove tag"),
  });

  const onRemoveTag = useStableCallback((tag: string) => removeTag.mutate(tag));
  const onApplyTags = useStableCallback((next: string[]) =>
    addTags.mutateAsync(next)
  );

  return {
    onRemoveTag,
    onApplyTags,
    isRemoving: removeTag.isPending,
    isApplying: addTags.isPending,
  };
}
