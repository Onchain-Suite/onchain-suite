"use client";

import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { NotAvailable } from "../not-available";
import { LeadAdsActions } from "./lead-ads-actions";
import { LeadAdsCredentials } from "./lead-ads-credentials";
import { LeadAdsFormsTable } from "./lead-ads-forms-table";
import { LeadAdsTestStatus } from "./lead-ads-test-status";
import { useLeadAdsEndpoint } from "@/integrations/hooks/use-lead-ads";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import { isNotDeployed } from "@/integrations/utils/connection-errors";

export interface LeadAdsPanelProps {
  recipe: AppRecipe;
}

/**
 * Google Lead Ads: a webhook URL and key for this workspace, the steps to
 * paste them into Google Ads, a live check for Google's test data, and where
 * each form's leads go. Creating the URL is an explicit click, never on open.
 */
export function LeadAdsPanel({ recipe }: LeadAdsPanelProps) {
  const { organizationId } = useAccountOrg();
  const { role, loading: roleLoading } = useMyOrgRole();
  const canManage = role === "OWNER" || role === "ADMIN";
  const { query, waiting, wait, create, rotate, remove } = useLeadAdsEndpoint(
    organizationId,
    canManage
  );

  if (roleLoading || (canManage && query.isLoading)) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }
  if (!canManage) {
    return (
      <Alert>
        <AlertDescription>
          Ask a workspace owner or admin to connect {recipe.name}.
        </AlertDescription>
      </Alert>
    );
  }
  if (query.error) {
    return isNotDeployed(query.error) ? (
      <NotAvailable name={recipe.name} />
    ) : (
      <Alert variant="destructive">
        <AlertDescription>{query.error.message}</AlertDescription>
      </Alert>
    );
  }

  const endpoint = query.data;
  if (!endpoint) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-muted-foreground">
          Create a webhook URL and key for this workspace, then paste both into
          your Google Ads lead form.
        </p>
        <Button
          size="sm"
          disabled={create.isPending}
          onClick={() =>
            create.mutate(undefined, {
              onError: (e) =>
                isNotDeployed(e)
                  ? toast.message("Google Lead Ads isn't available yet.")
                  : toast.error(e.message),
            })
          }
        >
          {create.isPending ? "Creating…" : "Create webhook URL"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <LeadAdsCredentials endpoint={endpoint} />
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        {(recipe.steps ?? []).map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <LeadAdsTestStatus
        endpoint={endpoint}
        waiting={waiting}
        onCheckAgain={wait}
      />
      <LeadAdsFormsTable orgId={organizationId} />
      <LeadAdsActions
        pending={rotate.isPending || remove.isPending}
        onRotate={() =>
          rotate.mutate(undefined, {
            onSuccess: () =>
              toast.success(
                "New URL and key ready. Paste them into Google Ads."
              ),
            onError: (e) => toast.error(e.message),
          })
        }
        onRemove={() =>
          remove.mutate(undefined, {
            onSuccess: () => toast.success(`${recipe.name} disconnected`),
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}
