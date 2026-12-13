"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type SyntheticEvent, useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { getSelectedOrganizationId } from "@/lib/utils";

import type { SendingApproval } from "@/settings/contracts";
import {
  sendingApprovalQueries,
  sendingApprovalService,
} from "@/settings/sending-approval.service";
import type { SetDraftField } from "@/settings/types/sending-profile-form";
import {
  draftFromApproval,
  profileDraftErrors,
  profileDraftToBody,
  type SendingProfileDraft,
} from "@/settings/utils/sending-approval";
import {
  canSaveSendingProfile,
  sendingProfileSavedMessage,
} from "@/settings/utils/sending-profile-save";

interface UseSendingProfileFormOptions {
  approval: SendingApproval;
  canEdit: boolean;
}

/** The sending profile draft, its validation, and the save that submits it. */
export function useSendingProfileForm({
  approval,
  canEdit,
}: UseSendingProfileFormOptions) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SendingProfileDraft>(() =>
    draftFromApproval(approval)
  );
  const errors = useMemo(() => profileDraftErrors(draft), [draft]);
  const body = useMemo(() => profileDraftToBody(draft), [draft]);
  const canSave = canSaveSendingProfile(canEdit, errors, body);

  const setField: SetDraftField = useCallback(
    (key, value) => setDraft((prev) => ({ ...prev, [key]: value })),
    []
  );

  const save = useMutation({
    mutationFn: () => sendingApprovalService.update(body),
    onSuccess: (next) => {
      queryClient.setQueryData(
        sendingApprovalQueries.detail(getSelectedOrganizationId()).queryKey,
        next
      );
      toast.success(sendingProfileSavedMessage(next.missing));
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : String(e)),
  });

  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (canSave) save.mutate();
  };

  return {
    draft,
    errors,
    canSave,
    saving: save.isPending,
    setField,
    submit,
  };
}
