"use client";

import { SettingsCard } from "../settings-card";
import { ApnsDialog } from "./push-credentials/apns-dialog";
import { FcmDialog } from "./push-credentials/fcm-dialog";
import { ProviderRow } from "./push-credentials/provider-row";
import { RemoveDialog } from "./push-credentials/remove-dialog";
import { WebPushNotice } from "./push-credentials/web-push-notice";
import {
  APNS_ROW_TITLE,
  FCM_ROW_TITLE,
  MOBILE_PUSH_HEADING,
  MOBILE_PUSH_HINT,
  PUSH_CARD_DESCRIPTION,
  PUSH_CARD_TITLE,
} from "@/settings/constants/push-credentials-card";
import { usePushCredentialsData } from "@/settings/hooks/use-push-credentials-data";
import { usePushCredentialsDialogs } from "@/settings/hooks/use-push-credentials-dialogs";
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
  const dialogs = usePushCredentialsDialogs();

  if (!canEdit) return null;

  return (
    <SettingsCard title={PUSH_CARD_TITLE} description={PUSH_CARD_DESCRIPTION}>
      <WebPushNotice />

      <div className="mt-6">
        <p className="text-sm font-semibold text-foreground">
          {MOBILE_PUSH_HEADING}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {MOBILE_PUSH_HINT}
        </p>
        <div className="mt-4 space-y-3">
          <ProviderRow
            title={APNS_ROW_TITLE}
            loading={isLoading}
            cred={apns}
            summary={apnsSummary(apns)}
            onSetUp={dialogs.openApns}
            onRemove={dialogs.removeApns}
          />
          <ProviderRow
            title={FCM_ROW_TITLE}
            loading={isLoading}
            cred={fcm}
            summary={fcmSummary(fcm)}
            onSetUp={dialogs.openFcm}
            onRemove={dialogs.removeFcm}
          />
        </div>
      </div>

      <ApnsDialog
        open={dialogs.apnsOpen}
        onOpenChange={dialogs.setApnsOpen}
        orgId={orgId}
        existing={apns}
        onSaved={invalidate}
      />
      <FcmDialog
        open={dialogs.fcmOpen}
        onOpenChange={dialogs.setFcmOpen}
        orgId={orgId}
        onSaved={invalidate}
      />
      <RemoveDialog
        provider={dialogs.removing}
        onOpenChange={dialogs.onRemoveOpenChange}
        orgId={orgId}
        onDone={invalidate}
      />
    </SettingsCard>
  );
}
