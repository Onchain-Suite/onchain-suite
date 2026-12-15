"use client";

import { memo, useMemo } from "react";

import { Switch } from "@/components/ui/switch";

import { formatRelativeTime } from "@/lib/date";

import { LeadRoutingRow } from "../lead-capture/lead-routing-row";
import type {
  LeadRoutingBody,
  MetaLeadAdsForm,
} from "@/integrations/contracts";
import type { ListOption } from "@/integrations/hooks/use-list-options";
import { activityLine } from "@/integrations/utils/lead-routing";
import {
  countsEveryLead,
  metaFormStatusLabel,
  metaFormTitle,
} from "@/integrations/utils/meta-lead-ads";

const LEADS = ["lead", "leads"] as const;

/** "Acme, Archived, 42 leads, last 3h ago". */
function formDetail(f: MetaLeadAdsForm): string {
  return [
    f.pageName,
    metaFormStatusLabel(f.status),
    activityLine(f.leads, LEADS, f.lastLeadAt, formatRelativeTime),
  ]
    .filter(Boolean)
    .join(", ");
}

export interface MetaFormRowProps {
  form: MetaLeadAdsForm;
  lists: readonly ListOption[];
  onSave: (formId: string, body: LeadRoutingBody) => void;
  /** Turn "every lead is an opt-in" on or off for this form. The PUT needs
   *  the form's list and tags too, so the row hands over its saved ones. */
  onConsentChange: (
    formId: string,
    rule: LeadRoutingBody,
    everyLead: boolean
  ) => void;
}

/**
 * One lead form: its list and tags, then whether every lead from it counts
 * as a marketing opt-in. Off by default, because filling a lead form is not
 * a sign-up; only a form whose own wording asks people to sign up should
 * turn it on.
 */
export const MetaFormRow = memo(function MetaFormRow({
  form,
  lists,
  onSave,
  onConsentChange,
}: MetaFormRowProps) {
  const title = metaFormTitle(form);
  const switchId = `meta-consent-${form.formId}`;
  const on = countsEveryLead(form.consentMode);
  const { formId, listId, tags } = form;

  const footer = useMemo(
    () => (
      <div className="flex items-start gap-2 pt-1">
        <Switch
          id={switchId}
          checked={on}
          onCheckedChange={(next) =>
            onConsentChange(formId, { listId, tags }, next)
          }
        />
        <div className="min-w-0">
          <label
            htmlFor={switchId}
            className="text-xs font-medium text-foreground"
          >
            Count every lead as opted in (this form is a sign-up form)
          </label>
          <p className="text-xs text-muted-foreground">
            {on
              ? "Every lead from this form can get your marketing. Keep this on only if the form itself asks people to sign up."
              : "Leave off unless the form's own wording asks people to sign up, like “Join our newsletter”. While off, a lead is opted in only if they tick a marketing box on the form."}
          </p>
        </div>
      </div>
    ),
    [switchId, on, formId, listId, tags, onConsentChange]
  );

  return (
    <LeadRoutingRow
      id={formId}
      title={title}
      detail={formDetail(form)}
      rule={form}
      lists={lists}
      onSave={onSave}
      footer={footer}
    />
  );
});
