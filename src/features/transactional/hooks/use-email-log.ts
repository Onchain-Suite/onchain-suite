"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { EmailListFilters } from "../contracts";
import { emailLogKeys, emailLogQueries } from "../emails.queries";
import { emailsService, toEmailFailure } from "../emails.service";
import { emailErrorCopy } from "../utils/email-log";

/** The workspace's Email API log, newest first, one cursor page at a time. */
export function useEmailLog(filters: EmailListFilters) {
  const { organizationId } = useAccountOrg();
  const query = useInfiniteQuery(emailLogQueries.list(organizationId, filters));
  return { ...query, organizationId };
}

/** One email with its recipients and events. Closed drawer, no request. */
export function useEmailDetail(id: string | null) {
  const { organizationId } = useAccountOrg();
  return useQuery(emailLogQueries.detail(organizationId, id));
}

interface RescheduleEmailInput {
  id: string;
  scheduledAt: string;
}

/**
 * Reschedule and cancel for a scheduled email. Both race the release sweeper,
 * so a `409 EMAIL_NOT_SCHEDULED` is expected now and then: it is reported as
 * what happened, and the log and the email are re-read either way so the row
 * never keeps offering an action that can no longer work.
 */
export function useEmailActions() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const orgId = organizationId ?? undefined;
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: emailLogKeys.all(organizationId),
    });
  const report = (err: unknown) => {
    const copy = emailErrorCopy(toEmailFailure(err));
    toast.error(copy.title, { description: copy.body });
  };

  const reschedule = useMutation({
    mutationFn: (input: RescheduleEmailInput) =>
      emailsService.reschedule(input.id, input.scheduledAt, orgId),
    onSuccess: () => toast.success("Email rescheduled."),
    onError: report,
    onSettled: refresh,
  });

  const cancel = useMutation({
    mutationFn: (id: string) => emailsService.cancel(id, orgId),
    onSuccess: () => toast.success("Email canceled. Nothing will be sent."),
    onError: report,
    onSettled: refresh,
  });

  return { reschedule, cancel };
}
