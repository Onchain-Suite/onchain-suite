"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

import { PASSWORD_TOASTS } from "@/settings/constants/security";

interface PasswordDraft {
  currentPassword: string;
  newPassword: string;
}

const EMPTY_DRAFT: PasswordDraft = { currentPassword: "", newPassword: "" };

export interface PasswordChange {
  isEditing: boolean;
  currentPassword: string;
  newPassword: string;
  loading: boolean;
  startEditing: () => void;
  cancel: () => void;
  setCurrentPassword: (value: string) => void;
  setNewPassword: (value: string) => void;
  submit: () => void;
}

/** The change-password editor: open/closed, the two fields, and the submit. */
export function usePasswordChange(): PasswordChange {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<PasswordDraft>(EMPTY_DRAFT);

  const reset = () => {
    setIsEditing(false);
    setDraft(EMPTY_DRAFT);
  };

  const change = useMutation({
    mutationFn: (values: PasswordDraft) =>
      authClient.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        revokeOtherSessions: true,
      }),
    onSuccess: () => {
      toast.success(PASSWORD_TOASTS.changed);
      reset();
    },
    onError: () => {
      toast.error(PASSWORD_TOASTS.failed);
    },
  });

  const submit = () => {
    if (!draft.currentPassword || !draft.newPassword) {
      toast.error(PASSWORD_TOASTS.missingFields);
      return;
    }
    change.mutate(draft);
  };

  return {
    isEditing,
    currentPassword: draft.currentPassword,
    newPassword: draft.newPassword,
    loading: change.isPending,
    startEditing: () => setIsEditing(true),
    cancel: reset,
    setCurrentPassword: (value) =>
      setDraft((prev) => ({ ...prev, currentPassword: value })),
    setNewPassword: (value) =>
      setDraft((prev) => ({ ...prev, newPassword: value })),
    submit,
  };
}
