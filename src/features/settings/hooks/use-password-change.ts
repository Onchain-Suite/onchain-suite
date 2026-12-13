"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

import { PASSWORD_TOASTS } from "@/settings/constants/security";
import {
  hasPasswordErrors,
  type PasswordChangeDraft,
  PasswordChangeError,
  type PasswordChangeErrors,
  validatePasswordChange,
} from "@/settings/utils/password-change";

const EMPTY_DRAFT: PasswordChangeDraft = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const NO_ERRORS: PasswordChangeErrors = {};

export interface PasswordChange {
  isEditing: boolean;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  /** Per-field messages; empty until the first submit attempt. */
  errors: PasswordChangeErrors;
  loading: boolean;
  startEditing: () => void;
  cancel: () => void;
  setCurrentPassword: (value: string) => void;
  setNewPassword: (value: string) => void;
  setConfirmPassword: (value: string) => void;
  submit: () => void;
}

/** The change-password editor: open/closed, the three fields, and the submit. */
export function usePasswordChange(): PasswordChange {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<PasswordChangeDraft>(EMPTY_DRAFT);
  const [attempted, setAttempted] = useState(false);

  const reset = () => {
    setIsEditing(false);
    setDraft(EMPTY_DRAFT);
    setAttempted(false);
  };
  const setField = (field: keyof PasswordChangeDraft, value: string) =>
    setDraft((prev) => ({ ...prev, [field]: value }));

  const change = useMutation({
    mutationFn: async (values: PasswordChangeDraft) => {
      const { error } = await authClient.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        revokeOtherSessions: true,
      });
      // better-auth resolves a refusal (wrong password, rate limit) as `{ error }`.
      if (error) {
        throw new PasswordChangeError(
          error.message?.trim() ? error.message : PASSWORD_TOASTS.refused
        );
      }
    },
    onSuccess: () => {
      toast.success(PASSWORD_TOASTS.changed);
      reset();
    },
    onError: (error) => {
      toast.error(
        error instanceof PasswordChangeError
          ? error.message
          : PASSWORD_TOASTS.failed
      );
    },
  });

  const errors = validatePasswordChange(draft);

  const submit = () => {
    if (hasPasswordErrors(errors)) {
      setAttempted(true);
      if (!draft.currentPassword || !draft.newPassword) {
        toast.error(PASSWORD_TOASTS.missingFields);
      }
      return;
    }
    change.mutate(draft);
  };

  return {
    isEditing,
    currentPassword: draft.currentPassword,
    newPassword: draft.newPassword,
    confirmPassword: draft.confirmPassword,
    errors: attempted ? errors : NO_ERRORS,
    loading: change.isPending,
    startEditing: () => setIsEditing(true),
    cancel: reset,
    setCurrentPassword: (value) => setField("currentPassword", value),
    setNewPassword: (value) => setField("newPassword", value),
    setConfirmPassword: (value) => setField("confirmPassword", value),
    submit,
  };
}
