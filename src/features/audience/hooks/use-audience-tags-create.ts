"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { audienceService } from "@/audience/audience.service";
import { AUDIENCE_TAGS_KEY } from "@/audience/constants/audience-page";

/** Create-tag mutation; `onCreated` runs after the success toast. */
export function useAudienceTagsCreate(onCreated: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      audienceService.createTag({ name: name.trim() }),
    onSuccess: () => {
      onCreated();
      toast.success("Tag created");
      queryClient
        .invalidateQueries({ queryKey: AUDIENCE_TAGS_KEY })
        .catch(() => undefined);
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't create tag"),
  });
}
