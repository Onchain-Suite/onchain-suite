"use client";

import { memo, type ReactNode, useMemo } from "react";

import { Switch } from "@/components/ui/switch";

import { LeadRoutingRow } from "./lead-routing-row";
import type {
  LeadConsentMode,
  LeadFormBody,
  LeadRoutingView,
} from "@/integrations/contracts";
import type { ListOption } from "@/integrations/hooks/use-list-options";
import {
  consentModeForSwitch,
  effectiveConsentMode,
} from "@/integrations/utils/lead-routing";

export interface ConsentCopy {
  /** The switch's label: "Count every booking as opted in…". */
  label: string;
  /** Under the switch while on. */
  on: string;
  /** Under the switch while off. */
  off: string;
}

export interface ConsentRoutingRowProps {
  id: string;
  title: string;
  detail?: ReactNode;
  rule: LeadRoutingView;
  /** The default's mode, for a form or appointment type row; leave out on
   *  the default row itself. */
  fallback?: LeadConsentMode | null;
  lists: readonly ListOption[];
  onSave: (id: string, body: LeadFormBody) => void;
  copy: ConsentCopy;
}

/**
 * A routing rule with its consent switch (Acuity, WordPress): the list and
 * tags, then whether every lead counts as a marketing opt-in. The switch
 * shows the mode that applies, the default's when the row has none of its
 * own, and saves with the row's list and tags.
 */
export const ConsentRoutingRow = memo(function ConsentRoutingRow({
  id,
  title,
  detail,
  rule,
  fallback,
  lists,
  onSave,
  copy,
}: ConsentRoutingRowProps) {
  const isDefault = fallback === undefined;
  const on =
    effectiveConsentMode(rule.consentMode, fallback ?? null) ===
    "every_submission";
  const inherited = !isDefault && rule.consentMode === null && on;
  const switchId = `consent-${id}`;
  const { listId, tags } = rule;

  const footer = useMemo(
    () => (
      <div className="flex items-start gap-2 pt-1">
        <Switch
          id={switchId}
          checked={on}
          onCheckedChange={(next) =>
            onSave(id, {
              listId,
              tags,
              consentMode: consentModeForSwitch(next, fallback ?? null),
            })
          }
        />
        <div className="min-w-0">
          <label
            htmlFor={switchId}
            className="text-xs font-medium text-foreground"
          >
            {copy.label}
          </label>
          <p className="text-xs text-muted-foreground">
            {inherited ? "On from the default. " : ""}
            {on ? copy.on : copy.off}
          </p>
        </div>
      </div>
    ),
    [switchId, on, inherited, id, listId, tags, fallback, onSave, copy]
  );

  return (
    <LeadRoutingRow
      id={id}
      title={title}
      detail={detail}
      rule={rule}
      lists={lists}
      onSave={onSave}
      footer={footer}
    />
  );
});
