"use client";

import CustomEvents from "./inapp/custom-events";
import IdentitySecretPanel from "./inapp/identity-secret-panel";
import InAppSection from "./inapp/inapp-section";
import KeysPanel from "./inapp/keys-panel";
import OriginsPanel from "./inapp/origins-panel";
import SectionStatus from "./inapp/section-status";
import SessionIndicator from "./inapp/session-indicator";
import SummaryCards from "./inapp/summary-cards";
import TestPushPanel from "./inapp/test-push-panel";
import { useInAppIntegration } from "@/settings/hooks/use-inapp-integration";
import {
  identitySummary,
  keysSummary,
  originsSummary,
} from "@/settings/utils/inapp-summary";

const InAppIntegration = () => {
  const {
    orgId,
    copied,
    onCopy,
    activePanel,
    togglePanel,
    session,
    keys,
    origins,
    identity,
    testPush,
  } = useInAppIntegration();

  return (
    <div className="space-y-6">
      {/* The modal header already titles this panel, so only the live
          session state is surfaced here. */}
      <SessionIndicator
        hasOrg={Boolean(orgId)}
        isLoading={session.isLoading}
        sessionCount={session.count}
      />

      <div className="space-y-5">
        {!orgId ? (
          <div className="rounded-xl border border-border/60 bg-muted/50 p-4 text-sm text-muted-foreground">
            Select an organization to manage in-app integration.
          </div>
        ) : (
          <>
            <SummaryCards
              keysLoading={keys.isLoading}
              hasKeys={keys.hasKeys}
              originsLoading={origins.isLoading}
              originCount={origins.count}
            />

            <InAppSection
              panel="keys"
              active={activePanel === "keys"}
              onToggle={togglePanel}
              summary={
                <SectionStatus
                  isLoading={keys.isLoading}
                  skeletonWidth="w-56"
                  text={keysSummary(keys.hasKeys)}
                />
              }
            >
              <KeysPanel
                keys={keys.publishableKeys}
                isLoading={keys.isLoading}
                isError={keys.isError}
                copied={copied}
                onCopy={onCopy}
              />
            </InAppSection>

            <InAppSection
              panel="origins"
              active={activePanel === "origins"}
              onToggle={togglePanel}
              summary={
                <SectionStatus
                  isLoading={origins.isLoading}
                  skeletonWidth="w-36"
                  text={originsSummary(origins.count)}
                />
              }
            >
              <OriginsPanel
                origins={origins.list}
                isLoading={origins.isLoading}
                isError={origins.isError}
                isAdding={origins.isAdding}
                isRemoving={origins.isRemoving}
                onAdd={origins.onAdd}
                onRemove={origins.onRemove}
              />
            </InAppSection>

            <InAppSection
              panel="identity"
              active={activePanel === "identity"}
              forceOpen={Boolean(identity.revealed)}
              onToggle={togglePanel}
              summary={
                <SectionStatus
                  isLoading={identity.isLoading}
                  skeletonWidth="w-40"
                  text={identitySummary(identity.configured)}
                />
              }
            >
              <IdentitySecretPanel
                status={identity.status}
                isLoading={identity.isLoading}
                isError={identity.isError}
                rotatingEnvironment={identity.rotatingEnvironment}
                revealed={identity.revealed}
                copied={copied}
                onRotate={identity.onRotate}
                onDismissRevealed={identity.onDismissRevealed}
                onCopy={onCopy}
              />
            </InAppSection>

            <InAppSection
              panel="test"
              active={activePanel === "test"}
              onToggle={togglePanel}
            >
              <TestPushPanel
                isSending={testPush.isSending}
                onSend={testPush.onSend}
              />
            </InAppSection>

            {keys.showMissingNotice ? (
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
      <CustomEvents copied={copied} onCopy={onCopy} />
    </div>
  );
};

export default InAppIntegration;
