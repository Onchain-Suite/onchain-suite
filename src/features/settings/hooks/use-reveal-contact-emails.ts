"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { audienceKeys } from "@/audience";
import { REVEAL_EMAILS_TOASTS } from "@/settings/constants/privacy";
import {
  projectSettingsQueries,
  projectSettingsSelectors,
  projectSettingsService,
} from "@/settings/project-settings.service";
import {
  revealToastMessage,
  withRevealContactEmails,
} from "@/settings/utils/reveal-contact-emails";

/** Whether contact emails show in the dashboard, and the switch to change it. */
export function useRevealContactEmails() {
  const queryClient = useQueryClient();
  const { organizationId } = useAccountOrg();

  const settingsQuery = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    select: projectSettingsSelectors.revealContactEmails,
  });

  const mutation = useMutation({
    mutationFn: (value: boolean) =>
      projectSettingsService.setRevealContactEmails(value),
    onSuccess: (data) => {
      queryClient.setQueryData(
        projectSettingsQueries.detail(organizationId).queryKey,
        (prev) => withRevealContactEmails(prev, data)
      );
      // Reachability/display changes, so refresh the audience views.
      queryClient.invalidateQueries({ queryKey: audienceKeys.all });
      toast.success(revealToastMessage(data.revealContactEmails));
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : REVEAL_EMAILS_TOASTS.failed),
  });

  return {
    reveal: settingsQuery.data ?? true,
    disabled: settingsQuery.isLoading || mutation.isPending,
    setReveal: (value: boolean) => mutation.mutate(value),
  };
}
