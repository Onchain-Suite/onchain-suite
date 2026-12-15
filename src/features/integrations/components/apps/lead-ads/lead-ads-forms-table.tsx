"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";

import { formatRelativeTime } from "@/lib/date";

import { LeadRoutingRow } from "../lead-capture/lead-routing-row";
import type { LeadAdsFormBody } from "@/integrations/contracts";
import { useLeadAdsForms } from "@/integrations/hooks/use-lead-ads";
import { useListOptions } from "@/integrations/hooks/use-list-options";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { leadAdsSaveMessage } from "@/integrations/utils/lead-ads";
import { activityLine } from "@/integrations/utils/lead-routing";

const LEADS = ["lead", "leads"] as const;

export interface LeadAdsFormsTableProps {
  orgId: string | null;
}

/** Each lead form Google has sent from, and the list and tags its leads get. */
export function LeadAdsFormsTable({ orgId }: LeadAdsFormsTableProps) {
  const { query, save } = useLeadAdsForms(orgId, true);
  const lists = useListOptions(orgId);
  const { mutate } = save;
  const onSave = useCallback(
    (formId: string, body: LeadAdsFormBody) =>
      mutate(
        { formId, body },
        { onError: (e) => toast.error(leadAdsSaveMessage(e)) }
      ),
    [mutate]
  );

  if (query.isLoading) return <Skeleton className="h-24 w-full rounded-xl" />;
  if (query.error) {
    return isNotDeployed(query.error) ? null : (
      <p className="text-xs text-destructive" role="alert">
        {query.error.message}
      </p>
    );
  }
  const forms = query.data ?? [];

  return (
    <section aria-label="Lead forms" className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-foreground">Lead forms</h3>
      {forms.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Forms show here after their first lead or test. Choose then which list
          each form&apos;s leads join.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
          {forms.map((f) => (
            <LeadRoutingRow
              key={f.formId}
              id={f.formId}
              // The server does not know the campaign name (always null
              // today), so the form id Google sends is the name people can
              // match in Google Ads.
              title={f.campaignName ?? `Form ${f.formId}`}
              detail={
                f.leads === 0 && !f.lastLeadAt
                  ? "0 leads"
                  : activityLine(
                      f.leads,
                      LEADS,
                      f.lastLeadAt,
                      formatRelativeTime
                    )
              }
              rule={f}
              lists={lists}
              onSave={onSave}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
