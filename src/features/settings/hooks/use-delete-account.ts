"use client";

import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { useOrgSwitcherContextOptional } from "@/layout/components/org-switcher-context";
import { apiClient } from "@/lib/api-client";
import { signOut } from "@/lib/auth-client";

import {
  DELETE_ACCOUNT_COPY,
  DELETE_CONFIRM_WORD,
} from "@/settings/constants/danger-zone";
import {
  deleteAccountErrorMessage,
  type WorkspaceName,
  workspaceNames,
} from "@/settings/utils/account-deletion";

export interface DeleteAccountController {
  open: boolean;
  setOpen: (open: boolean) => void;
  openDialog: () => void;
  confirmText: string;
  setConfirmText: (value: string) => void;
  workspaces: WorkspaceName[];
  pending: boolean;
  canConfirm: boolean;
  confirm: () => void;
}

/** Self-serve account deletion: the confirm dialog and `DELETE /auth/account`. */
export function useDeleteAccount(): DeleteAccountController {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const organizations = useOrgSwitcherContextOptional()?.organizations;
  const workspaces = useMemo(
    () => workspaceNames(organizations),
    [organizations]
  );

  const deleteAccount = useMutation({
    mutationFn: async () => {
      await apiClient.delete("/auth/account");
    },
    onSuccess: async () => {
      toast.success(DELETE_ACCOUNT_COPY.deleted);
      await signOut();
    },
    onError: (error: unknown) => {
      toast.error(deleteAccountErrorMessage(error));
    },
  });

  const openDialog = useStableCallback(() => {
    setConfirmText("");
    setOpen(true);
  });
  const confirm = useStableCallback(() => deleteAccount.mutate());

  return {
    open,
    setOpen,
    openDialog,
    confirmText,
    setConfirmText,
    workspaces,
    pending: deleteAccount.isPending,
    canConfirm:
      confirmText.trim() === DELETE_CONFIRM_WORD && !deleteAccount.isPending,
    confirm,
  };
}
