"use client";

import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import CustomEvents from "./inapp/custom-events";
import IdentitySecretPanel from "./inapp/identity-secret-panel";
import KeysPanel from "./inapp/keys-panel";
import OriginsPanel from "./inapp/origins-panel";
import SectionHeader from "./inapp/section-header";
import SessionIndicator from "./inapp/session-indicator";
import SummaryCards from "./inapp/summary-cards";
import TestPushPanel from "./inapp/test-push-panel";
import type { InAppPanel } from "@/settings/constants/inapp-settings";
import { useInAppIdentitySecret } from "@/settings/hooks/use-inapp-identity-secret";
import { useInAppCopy } from "@/settings/hooks/use-inapp-settings-copy";
import { useInAppSettingsData } from "@/settings/hooks/use-inapp-settings-data";
import {
  type AddOriginVariables,
  useInAppOriginMutations,
  useInAppTestPushMutation,
} from "@/settings/hooks/use-inapp-settings-mutations";
import type { TestPushDraft } from "@/settings/utils/inapp-settings-format";

const InAppIntegration = () => {
  const { orgId, statusQuery, originsQuery, status, origins } =
    useInAppSettingsData();
  const { addOrigin, removeOrigin } = useInAppOriginMutations(orgId);
  const testPush = useInAppTestPushMutation(orgId);
  const identity = useInAppIdentitySecret(orgId);
  const { copied, copy } = useInAppCopy();
  const [activePanel, setActivePanel] = useState<InAppPanel | null>(null);

  const togglePanel = (panel: InAppPanel) =>
    setActivePanel((current) => (current === panel ? null : panel));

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
  const identityStatus = identity.statusQuery.data;
  const identityConfigured =
    identityStatus?.production.configured === true ||
    identityStatus?.development.configured === true;

  const hasKeys =
    Boolean(status.publishableKeys.production) ||
    Boolean(status.publishableKeys.test);
  const keysLoading = statusQuery.isLoading;
  const originCount = origins.length;

  return (
    <div className="space-y-6">
      {/* The modal header already titles this panel, so only the live
          session state is surfaced here. */}
      <SessionIndicator
        hasOrg={Boolean(orgId)}
        isLoading={statusQuery.isLoading}
        sessionCount={status.sessionCount}
      />

      <div className="space-y-5">
        {!orgId ? (
          <div className="rounded-xl border border-border/60 bg-muted/50 p-4 text-sm text-muted-foreground">
            Select an organization to manage in-app integration.
          </div>
        ) : (
          <>
            <SummaryCards
              keysLoading={keysLoading}
              hasKeys={hasKeys}
              originsLoading={originsQuery.isLoading}
              originCount={originCount}
            />

            <div className="space-y-3 border-t border-border/60 pt-6">
              <SectionHeader
                title="Publishable keys"
                description="Public keys the client SDK uses to initialize in-app sessions. Secret (`sk_*`) keys live in the Developer API card, never here."
                toggleLabel={
                  activePanel === "keys" ? "Hide keys" : "Manage keys"
                }
                onToggle={() => togglePanel("keys")}
              >
                <div className="mt-2 text-xs text-muted-foreground">
                  {keysLoading ? (
                    <Skeleton className="h-4 w-56" />
                  ) : hasKeys ? (
                    "Publishable keys configured"
                  ) : (
                    "Publishable keys unavailable"
                  )}
                </div>
              </SectionHeader>
              {activePanel === "keys" ? (
                <KeysPanel
                  keys={status.publishableKeys}
                  isLoading={keysLoading}
                  isError={statusQuery.isError}
                  copied={copied}
                  onCopy={copyStable}
                />
              ) : null}
            </div>

            <div className="space-y-3 border-t border-border/60 pt-6">
              <SectionHeader
                title="Allowed origins"
                description="Approve the frontends that can initialize in-app sessions and request delivery."
                toggleLabel={
                  activePanel === "origins"
                    ? "Hide origin manager"
                    : "Manage origins"
                }
                onToggle={() => togglePanel("origins")}
              >
                <div className="mt-2 text-xs text-muted-foreground">
                  {originsQuery.isLoading ? (
                    <Skeleton className="h-4 w-36" />
                  ) : (
                    `${originCount} origin${originCount === 1 ? "" : "s"} configured`
                  )}
                </div>
              </SectionHeader>
              {activePanel === "origins" ? (
                <OriginsPanel
                  origins={origins}
                  isLoading={originsQuery.isLoading}
                  isError={originsQuery.isError}
                  isAdding={addOrigin.isPending}
                  isRemoving={removeOrigin.isPending}
                  onAdd={addOriginStable}
                  onRemove={removeOriginStable}
                />
              ) : null}
            </div>

            <div className="space-y-3 border-t border-border/60 pt-6">
              <SectionHeader
                title="Users without wallets"
                description="Reach your signed-in web2 users in the browser and in your mobile app. Your server vouches for each user with a token signed by this secret; we store only a one-way hash of their ID."
                toggleLabel={
                  activePanel === "identity"
                    ? "Hide user signing secret"
                    : "Manage user signing secret"
                }
                onToggle={() => togglePanel("identity")}
              >
                <div className="mt-2 text-xs text-muted-foreground">
                  {identity.statusQuery.isLoading ? (
                    <Skeleton className="h-4 w-40" />
                  ) : identityConfigured ? (
                    "User signing secret configured"
                  ) : (
                    "No user signing secret yet"
                  )}
                </div>
              </SectionHeader>
              {activePanel === "identity" || identity.revealed ? (
                <IdentitySecretPanel
                  status={identityStatus}
                  isLoading={identity.statusQuery.isLoading}
                  isError={identity.statusQuery.isError}
                  rotatingEnvironment={
                    identity.rotate.isPending
                      ? (identity.rotate.variables ?? null)
                      : null
                  }
                  revealed={identity.revealed}
                  copied={copied}
                  onRotate={rotateIdentitySecret}
                  onDismissRevealed={dismissIdentitySecret}
                  onCopy={copyStable}
                />
              ) : null}
            </div>

            <div className="space-y-3 border-t border-border/60 pt-6">
              <SectionHeader
                title="Test push"
                description="Send a single in-app message to a wallet to validate delivery, content, and CTA behavior."
                toggleLabel={
                  activePanel === "test"
                    ? "Hide test composer"
                    : "Compose test push"
                }
                onToggle={() => togglePanel("test")}
              />
              {activePanel === "test" ? (
                <TestPushPanel
                  isSending={testPush.isPending}
                  onSend={sendTestPush}
                />
              ) : null}
            </div>

            {statusQuery.isSuccess && !statusQuery.isError && !hasKeys ? (
              <div className="rounded-xl border border-dashed border-border/70 bg-muted/30 p-4 text-sm text-muted-foreground">
                Publishable keys are not available for this org yet. Confirm you
                are an org admin and that `GET /integrations/inapp/status`
                returns publishable keys. Secret (`sk_*`) keys are managed in
                the Developer API card.
              </div>
            ) : null}
          </>
        )}
      </div>
      <CustomEvents copied={copied} onCopy={copyStable} />
    </div>
  );
};

export default InAppIntegration;
