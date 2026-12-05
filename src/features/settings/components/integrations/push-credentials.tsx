"use client";

import { useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { SettingsCard } from "../settings-card";
import { ApnsDialog } from "./push-credentials/apns-dialog";
import { FcmDialog } from "./push-credentials/fcm-dialog";
import { ProviderRow } from "./push-credentials/provider-row";
import { RemoveDialog } from "./push-credentials/remove-dialog";
import { WebPushNotice } from "./push-credentials/web-push-notice";
import { usePushCredentialsData } from "@/settings/hooks/use-push-credentials-data";
import type { PushProvider } from "@/settings/push-credentials.service";
import {
  apnsSummary,
  fcmSummary,
} from "@/settings/utils/push-credentials-format";

/**
 * Notifications. Web push needs no setup; native (APNs/FCM) is the optional
 * upgrade. OWNER/ADMIN only - hidden for other roles rather than 403-ing.
 */
export function PushCredentialsCard() {
  const { canEdit, orgId, isLoading, apns, fcm, invalidate } =
    usePushCredentialsData();
  const [apnsOpen, setApnsOpen] = useState(false);
  const [fcmOpen, setFcmOpen] = useState(false);
  const [removing, setRemoving] = useState<PushProvider | null>(null);

  const openApns = useStableCallback(() => setApnsOpen(true));
  const openFcm = useStableCallback(() => setFcmOpen(true));
  const removeApns = useStableCallback(() => setRemoving("apns"));
  const removeFcm = useStableCallback(() => setRemoving("fcm"));
  const onRemoveOpenChange = useStableCallback((o: boolean) => {
    if (!o) setRemoving(null);
  });

  if (!canEdit) return null;

  return (
    <SettingsCard
      title="Notifications"
      description="Web push works out of the box. Add mobile credentials only if you ship a native iOS or Android app."
    >
      <WebPushNotice />

      <div className="mt-6">
        <p className="text-sm font-semibold text-foreground">Mobile app push</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Only needed if you have a native iOS or Android app.
        </p>
        <div className="mt-4 space-y-3">
          <ProviderRow
            title="iOS · APNs"
            loading={isLoading}
            cred={apns}
            summary={apnsSummary(apns)}
            onSetUp={openApns}
            onRemove={removeApns}
          />
          <ProviderRow
            title="Android · FCM"
            loading={isLoading}
            cred={fcm}
            summary={fcmSummary(fcm)}
            onSetUp={openFcm}
            onRemove={removeFcm}
          />
        </div>
      </div>

      <ApnsDialog
        open={apnsOpen}
        onOpenChange={setApnsOpen}
        orgId={orgId}
        existing={apns}
        onSaved={invalidate}
      />
      <FcmDialog
        open={fcmOpen}
        onOpenChange={setFcmOpen}
        orgId={orgId}
        onSaved={invalidate}
      />
      <RemoveDialog
        provider={removing}
        onOpenChange={onRemoveOpenChange}
        orgId={orgId}
        onDone={invalidate}
      />
    </SettingsCard>
  );
}
