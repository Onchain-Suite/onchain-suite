"use client";

import { useState } from "react";

import { CommerceDisconnect } from "./commerce-disconnect";
import { CommerceSettingsForm } from "./commerce-settings-form";
import { CommerceSyncCard } from "./commerce-sync-card";
import { WooConsentDeclaration } from "./woo-consent-declaration";
import type {
  CommerceProvider,
  CommerceStatus,
} from "@/integrations/contracts";
import { supportsPause } from "@/integrations/utils/commerce";

export interface CommerceConnectedProps {
  provider: CommerceProvider;
  status: CommerceStatus;
  canManage: boolean;
}

/** A connected store: its sync, the consent hold (WooCommerce), where its
 *  customers land, and the way out. Members see the sync only. */
export function CommerceConnected({
  provider,
  status,
  canManage,
}: CommerceConnectedProps) {
  // A server that answers 404 to pause has no pause after all: hide it.
  const [pauseMissing, setPauseMissing] = useState(false);
  const canPause = canManage && supportsPause(status) && !pauseMissing;

  return (
    <div className="flex flex-col gap-5">
      <CommerceSyncCard
        provider={provider}
        status={status}
        canManage={canManage}
        canPause={canPause}
        onPauseMissing={() => setPauseMissing(true)}
      />
      {canManage && status.needsConsentDeclaration ? (
        <WooConsentDeclaration />
      ) : null}
      {canManage ? <CommerceSettingsForm provider={provider} /> : null}
      {canManage ? (
        <CommerceDisconnect
          provider={provider}
          canPause={canPause && status.paused !== true}
        />
      ) : null}
    </div>
  );
}
