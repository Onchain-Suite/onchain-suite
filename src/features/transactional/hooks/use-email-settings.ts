"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { UpdateEmailSettingsInput } from "../contracts/settings";
import { toEmailFailure } from "../emails.service";
import { emailSettingsService } from "../settings.service";
import { emailErrorCopy } from "../utils/email-log";
import { settingsKeys } from "../utils/settings";
import { DeveloperApiError } from "@/features/integrations/developer.service";
import { useAccountOrg } from "@/features/settings/components/account/use-account-org";

export function useEmailSettings() {
  const { organizationId } = useAccountOrg();
  return useQuery({
    queryKey: settingsKeys.detail(organizationId),
    enabled: Boolean(organizationId),
    queryFn: ({ signal }) =>
      emailSettingsService.get(organizationId ?? undefined, signal),
    retry: (count, err) =>
      !(
        err instanceof DeveloperApiError &&
        (err.status === 401 || err.status === 403 || err.status === 404)
      ) && count < 1,
  });
}

export function useUpdateEmailSettings() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateEmailSettingsInput) =>
      emailSettingsService.update(input, organizationId ?? undefined),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsKeys.detail(organizationId), saved);
      toast.success("Retention saved.", {
        description: "The hourly purge applies it from its next run.",
      });
    },
    onError: (err) => {
      const failure = toEmailFailure(err);
      const copy =
        failure?.status === 422
          ? {
              title: "Check the values",
              body: failure.message ?? "One of the values is out of range.",
            }
          : emailErrorCopy(failure);
      toast.error(copy.title, { description: copy.body });
    },
  });
}
