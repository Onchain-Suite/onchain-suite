"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { UpdateEmailSettingsInput } from "../contracts";
import { toEmailFailure } from "../emails.service";
import { settingsKeys, settingsQueries } from "../settings.queries";
import { emailSettingsService } from "../settings.service";
import { emailErrorCopy } from "../utils/email-log";

export function useEmailSettings() {
  const { organizationId } = useAccountOrg();
  return useQuery(settingsQueries.detail(organizationId));
}

export function useUpdateEmailSettings() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateEmailSettingsInput) =>
      emailSettingsService.update(input, organizationId ?? undefined),
    onSuccess: (saved, input) => {
      queryClient.setQueryData(settingsKeys.detail(organizationId), saved);
      const retention =
        "body_retention_days" in input || "log_retention_days" in input;
      if (retention) {
        toast.success("Retention saved.", {
          description: "The hourly purge applies it from its next run.",
        });
      } else {
        toast.success("Settings saved.");
      }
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
