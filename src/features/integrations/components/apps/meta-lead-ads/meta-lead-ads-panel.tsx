"use client";

import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";
import { formatRelativeTime } from "@/lib/date";

import { ConnectedHeader } from "../lead-capture/connected-header";
import { LeadCaptureConnect } from "../lead-capture/lead-capture-connect";
import { LeadCaptureDisconnect } from "../lead-capture/lead-capture-disconnect";
import { NotAvailable } from "../not-available";
import { MetaFormsTable } from "./meta-forms-table";
import { MetaPagesList } from "./meta-pages-list";
import {
  useMetaLeadAdsMutations,
  useMetaLeadAdsStatus,
} from "@/integrations/hooks/use-meta-lead-ads";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";
import { metaErrorText } from "@/integrations/utils/meta-lead-ads";

const NAME = "Meta Lead Ads";
const CONNECTOR = "meta_lead_ads";
const LEADS = ["lead", "leads"] as const;

/** Until Meta's app review grants the lead permissions, only people Meta
 *  lists on our app can sign in (API.md, 2026-12-15). */
const REVIEW_NOTE =
  "Meta is still reviewing our app, so for now only accounts our team has added can connect. Everyone else can connect once the review is done.";

const DISCONNECT = [
  "New leads from your Pages stop arriving. Contacts already here stay, with their lists and tags.",
  "Each form's list and tags are kept in case you connect again. To remove our app from your Facebook account too, do it in your Facebook settings.",
];

/**
 * Meta Lead Ads, end to end: connect with Facebook, switch on Pages, route
 * each lead form, disconnect. The status read is the source of truth for
 * "connected". Settings are OWNER/ADMIN only.
 */
export function MetaLeadAdsPanel() {
  const { organizationId } = useAccountOrg();
  const { role, loading: roleLoading } = useMyOrgRole();
  const canManage = role === "OWNER" || role === "ADMIN";
  const status = useMetaLeadAdsStatus(organizationId, canManage);
  const { disconnect } = useMetaLeadAdsMutations(organizationId);

  if (roleLoading || (canManage && status.isLoading)) {
    return <Skeleton className="h-32 w-full rounded-xl" />;
  }
  if (!canManage) {
    return (
      <Alert>
        <AlertDescription>
          Ask a workspace owner or admin to connect {NAME}.
        </AlertDescription>
      </Alert>
    );
  }
  if (status.error) {
    return isNotDeployed(status.error) ? (
      <NotAvailable name={NAME} />
    ) : (
      <Alert variant="destructive">
        <AlertDescription>{metaErrorText(status.error)}</AlertDescription>
      </Alert>
    );
  }

  const { data } = status;
  if (!data?.connected) {
    return (
      <LeadCaptureConnect
        connector={CONNECTOR}
        name={NAME}
        signInWith="Facebook"
        orgId={organizationId}
        configured={data?.configured ?? true}
        note={REVIEW_NOTE}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <ConnectedHeader
        name={NAME}
        account={data.account?.name ?? null}
        activity={activityLine(
          data.leads,
          LEADS,
          data.lastLeadAt,
          formatRelativeTime
        )}
        needsReconnect={data.reconnectRequired}
      />
      {data.reconnectRequired ? (
        <Alert variant="warning">
          <AlertTitle>Reconnect with Facebook</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <p>
              Your Facebook sign-in has expired. Pages you switched on keep
              sending leads; reconnect to add or change Pages.
            </p>
            <LeadCaptureConnect
              connector={CONNECTOR}
              name={NAME}
              signInWith="Facebook"
              orgId={organizationId}
              configured={data.configured}
              reconnect
            />
          </AlertDescription>
        </Alert>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Each lead arrives as a contact with their answers to your form, email or
        not. Unless they ticked a marketing opt-in box on the form, they
        aren&apos;t opted in to marketing until they confirm.
      </p>
      <MetaPagesList orgId={organizationId} status={data} />
      <MetaFormsTable orgId={organizationId} />
      <LeadCaptureDisconnect
        name={NAME}
        consequences={DISCONNECT}
        pending={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => toast.success(`${NAME} disconnected`),
            onError: (e) => toast.error(metaErrorText(e)),
          })
        }
      />
    </div>
  );
}
