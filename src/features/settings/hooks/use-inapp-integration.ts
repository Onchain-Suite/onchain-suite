"use client";

import { useCallback, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { InAppPanel } from "../constants/inapp-settings";
import type { TestPushDraft } from "../utils/inapp-settings-format";
import {
  hasPublishableKeys,
  isIdentityConfigured,
} from "../utils/inapp-summary";
import { useInAppIdentitySecret } from "./use-inapp-identity-secret";
import { useInAppCopy } from "./use-inapp-settings-copy";
import { useInAppSettingsData } from "./use-inapp-settings-data";
import {
  type AddOriginVariables,
  useInAppOriginMutations,
  useInAppTestPushMutation,
} from "./use-inapp-settings-mutations";

/**
 * Everything the in-app integration card shows: org, keys, origins, the user
 * signing secret, test push, clipboard feedback and which section is open.
 */
export function useInAppIntegration() {
  const { orgId, statusQuery, originsQuery, status, origins } =
    useInAppSettingsData();
  const { addOrigin, removeOrigin } = useInAppOriginMutations(orgId);
  const testPush = useInAppTestPushMutation(orgId);
  const identity = useInAppIdentitySecret(orgId);
  const { copied, copy } = useInAppCopy();
  const [activePanel, setActivePanel] = useState<InAppPanel | null>(null);

  const togglePanel = useCallback(
    (panel: InAppPanel) =>
      setActivePanel((current) => (current === panel ? null : panel)),
    []
  );

  const addOriginStable = useStableCallback(
    (vars: AddOriginVariables, onSuccess: () => void) =>
      addOrigin.mutate(vars, { onSuccess })
  );
  const removeOriginStable = useStableCallback((originId: string) =>
    removeOrigin.mutate(originId)
  );
  const sendTestPush = useStableCallback(
    (draft: TestPushDraft, onSuccess: () => void) =>
      testPush.mutate(draft, { onSuccess })
  );
  const copyStable = useStableCallback(copy);
  const rotateIdentitySecret = useStableCallback(
    (environment: "production" | "development") =>
      identity.rotate.mutate(environment)
  );
  const dismissIdentitySecret = useStableCallback(identity.dismissRevealed);

  const hasKeys = hasPublishableKeys(status.publishableKeys);

  return {
    orgId,
    copied,
    onCopy: copyStable,
    activePanel,
    togglePanel,
    session: {
      isLoading: statusQuery.isLoading,
      count: status.sessionCount,
    },
    keys: {
      publishableKeys: status.publishableKeys,
      hasKeys,
      isLoading: statusQuery.isLoading,
      isError: statusQuery.isError,
      showMissingNotice:
        statusQuery.isSuccess && !statusQuery.isError && !hasKeys,
    },
    origins: {
      list: origins,
      count: origins.length,
      isLoading: originsQuery.isLoading,
      isError: originsQuery.isError,
      isAdding: addOrigin.isPending,
      isRemoving: removeOrigin.isPending,
      onAdd: addOriginStable,
      onRemove: removeOriginStable,
    },
    identity: {
      status: identity.statusQuery.data,
      configured: isIdentityConfigured(identity.statusQuery.data),
      isLoading: identity.statusQuery.isLoading,
      isError: identity.statusQuery.isError,
      rotatingEnvironment: identity.rotate.isPending
        ? (identity.rotate.variables ?? null)
        : null,
      revealed: identity.revealed,
      onRotate: rotateIdentitySecret,
      onDismissRevealed: dismissIdentitySecret,
    },
    testPush: { isSending: testPush.isPending, onSend: sendTestPush },
  };
}
