"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import type { PasskeyRecord } from "@/lib/passkey";

import { PASSKEYS_STALE_TIME_MS } from "@/settings/constants/passkeys";
import { usePasskeyMutations } from "@/settings/hooks/use-passkey-mutations";
import { useWebAuthnSupported } from "@/settings/hooks/use-webauthn-supported";
import { securityQueries } from "@/settings/security.queries";
import { getPasskeysView, type PasskeysView } from "@/settings/utils/passkeys";

const NO_PASSKEYS: PasskeyRecord[] = [];

export interface PasskeysController {
  view: PasskeysView;
  passkeys: PasskeyRecord[];
  webAuthnSupported: boolean | null;
  isAdding: boolean;
  /** The header button is hidden when the empty state carries its own CTA. */
  showHeaderAddButton: boolean;
  addPending: boolean;
  renamingId: string | null;
  deletingId: string | null;
  startAdding: () => void;
  cancelAdding: () => void;
  submitAdd: (name: string) => void;
  retry: () => void;
  rename: (id: string, name: string) => void;
  remove: (id: string) => void;
}

/** Everything the passkeys section reads and does: list, add, rename, delete. */
export function usePasskeys(): PasskeysController {
  const [isAdding, setIsAdding] = useState(false);
  const webAuthnSupported = useWebAuthnSupported();
  const query = useQuery({
    ...securityQueries.passkeys(),
    staleTime: PASSKEYS_STALE_TIME_MS,
  });
  const closeAddForm = useCallback(() => setIsAdding(false), []);
  const { add, rename, remove } = usePasskeyMutations({
    onAdded: closeAddForm,
  });

  const passkeys = query.data ?? NO_PASSKEYS;
  const view = getPasskeysView({
    isPending: query.isPending,
    isError: query.isError,
    count: passkeys.length,
  });

  const startAdding = useCallback(() => setIsAdding(true), []);
  const submitAdd = useStableCallback((name: string) => {
    if (add.isPending) return;
    add.mutate(name);
  });
  const retry = useStableCallback(() => {
    query.refetch();
  });
  const renamePasskey = useStableCallback((id: string, name: string) => {
    rename.mutate({ id, name });
  });
  const removePasskey = useStableCallback((id: string) => {
    remove.mutate(id);
  });

  return {
    view,
    passkeys,
    webAuthnSupported,
    isAdding,
    showHeaderAddButton:
      webAuthnSupported === true && !isAdding && view !== "empty",
    addPending: add.isPending,
    renamingId: rename.isPending ? (rename.variables?.id ?? null) : null,
    deletingId: remove.isPending ? (remove.variables ?? null) : null,
    startAdding,
    cancelAdding: closeAddForm,
    submitAdd,
    retry,
    rename: renamePasskey,
    remove: removePasskey,
  };
}
