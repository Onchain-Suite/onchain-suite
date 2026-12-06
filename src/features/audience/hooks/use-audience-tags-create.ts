"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { audienceKeys } from "../audience.queries";
import { audienceService } from "@/audience/audience.service";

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
        .invalidateQueries({ queryKey: audienceKeys.tagsAll() })
        .catch(() => undefined);
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't create tag"),
  });
}
