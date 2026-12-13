"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { apiClient } from "@/lib/api-client";

import { PROFILE_TOASTS } from "@/settings/constants/profile-details";
import { userProfileKeys } from "@/settings/profile.queries";
import type { ProfileDetailsFormState } from "@/settings/types/profile-form";
import { buildProfilePayload } from "@/settings/utils/profile-details";

interface UseSaveUserProfileOptions {
  /** Called once the refreshed profile has landed, before the success toast. */
  onSaved: () => void;
}

/** `PUT /user/profile`, then refetch the profile the form reads from. */
export function useSaveUserProfile({ onSaved }: UseSaveUserProfileOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ProfileDetailsFormState) => {
      await apiClient.put("/user/profile", buildProfilePayload(values));
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: userProfileKeys.detail(),
      });
      onSaved();
      toast.success(PROFILE_TOASTS.saved);
    },
    onError: () => {
      toast.error(PROFILE_TOASTS.failed);
    },
  });
}
